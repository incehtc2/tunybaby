-- =====================================================================
-- Faz 5 · Yönetim paneli (spec §11, §9)
-- Panel tablolara RLS üzerinden doğrudan yazar (ürün, banner, kupon...). Birden çok tabloyu
-- tutarlı değiştirmesi gereken işlemler (kargo, iptal, iade, toplu stok, CSV içe aktarma)
-- ve kişisel veri erişimi aşağıdaki rol kontrollü fonksiyonlardan geçer.
-- Hata kodları: 42501 = yetkisiz, P0001 = iş kuralı (mesaj = i18n anahtarı).
-- =====================================================================

alter table public.store_settings
  add column low_stock_threshold integer not null default 3 check (low_stock_threshold >= 0);

alter table public.orders add column cancel_reason text check (char_length(cancel_reason) <= 300);
alter table public.returns add column staff_note text check (char_length(staff_note) <= 500);

-- Denetim kaydı kapsamı genişler (spec §9: "tüm kritik işlemlerde").
create trigger audit_reviews after update or delete on public.reviews
  for each row execute function public.audit_trigger();
create trigger audit_returns after update on public.returns
  for each row execute function public.audit_trigger();
create trigger audit_shipments after insert or update on public.shipments
  for each row execute function public.audit_trigger();
create trigger audit_categories after insert or update or delete on public.categories
  for each row execute function public.audit_trigger();
create trigger audit_collections after insert or update or delete on public.collections
  for each row execute function public.audit_trigger();

-- Panel listeleri için indeksler
create index orders_status_created_idx on public.orders (status, created_at desc);
create index orders_paid_at_idx on public.orders (paid_at) where paid_at is not null;
create index reviews_status_idx on public.reviews (status, created_at desc);
create index product_variants_low_stock_idx on public.product_variants (stock_qty) where is_active;

-- ---------------------------------------------------------------------
-- Yardımcılar
-- ---------------------------------------------------------------------
create or replace function public.require_staff(variadic roles public.staff_role[])
returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.staff_roles sr where sr.user_id = auth.uid() and sr.role = any (roles)
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end $$;
revoke execute on function public.require_staff(public.staff_role[]) from public, anon;

-- Oturumdaki personelin rolleri (panel menüsü ve sayfa erişimi için).
create or replace function public.my_staff_roles()
returns public.staff_role[]
language sql stable security definer set search_path = ''
as $$
  select coalesce(array_agg(role order by role), '{}') from public.staff_roles where user_id = auth.uid();
$$;

-- Kişisel veri erişimi denetim kaydı (spec §11 "Kullanıcılar").
create or replace function public.log_pii_access(p_entity text, p_entity_id text, p_detail jsonb default null)
returns void
language sql security definer set search_path = ''
as $$
  insert into public.audit_logs (actor_id, action, entity, entity_id, diff)
  values (auth.uid(), 'pii_read', p_entity, p_entity_id, p_detail);
$$;
revoke execute on function public.log_pii_access(text, text, jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Dashboard (spec §11): günlük satış, sipariş sayısı, ortalama sepet, sepeti terk, en çok satanlar
-- "Satış" = ödemesi alınmış (paid / kısmi iade / iade) siparişlerin ödeme günü. İptaller hariç.
-- ---------------------------------------------------------------------
create or replace function public.admin_dashboard(p_days int default 30)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  -- Günler mağazanın saat dilimine (İstanbul) göre: aralık başı ve grafik günleri aynı takvimi kullanır.
  today_tr date := (now() at time zone 'Europe/Istanbul')::date;
  first_day date;
  since timestamptz;
  result jsonb;
  abandoned int;
  converted int;
begin
  perform public.require_staff('admin', 'editor', 'warehouse', 'support');
  if p_days is null or p_days not between 1 and 365 then
    raise exception 'invalid_range' using errcode = 'P0001';
  end if;
  first_day := today_tr - (p_days - 1);
  since := first_day::timestamp at time zone 'Europe/Istanbul';

  -- TODO(spec): Misafir sepeti cihazda tutulduğu için terk oranı yalnızca giriş yapmış kullanıcıların
  -- sunucu sepetlerinden hesaplanır. Analitik (§12) eklendiğinde checkout_started olayıyla değiştirilecek.
  select count(*) into abandoned
  from public.carts c
  where c.user_id is not null and c.updated_at >= since
    and exists (select 1 from public.cart_items ci where ci.cart_id = c.id)
    and not exists (select 1 from public.orders o where o.user_id = c.user_id and o.created_at >= c.updated_at);
  select count(*) into converted
  from public.orders where paid_at >= since and status <> 'cancelled';

  with paid as (
    select * from public.orders
    where paid_at >= since and status <> 'cancelled'
  ),
  days as (
    select d::date as day from generate_series(first_day::timestamp, today_tr::timestamp, interval '1 day') d
  )
  select jsonb_build_object(
    'days', p_days,
    'revenue_kurus', coalesce((select sum(grand_total_kurus) from paid), 0),
    'order_count', (select count(*) from paid),
    'avg_order_kurus', coalesce((select round(avg(grand_total_kurus))::int from paid), 0),
    'abandoned_carts', abandoned,
    'abandon_rate', case when abandoned + converted = 0 then 0
                         else round(abandoned::numeric / (abandoned + converted), 4) end,
    'failed_payments', (select count(*) from public.orders where created_at >= since and payment_status = 'failed'),
    'daily', (
      select jsonb_agg(jsonb_build_object(
        'day', days.day,
        'revenue_kurus', coalesce(s.revenue, 0),
        'order_count', coalesce(s.cnt, 0)
      ) order by days.day)
      from days
      left join (
        select (paid_at at time zone 'Europe/Istanbul')::date as day, sum(grand_total_kurus) revenue, count(*) cnt
        from paid group by 1
      ) s on s.day = days.day
    ),
    'top_products', coalesce((
      select jsonb_agg(t order by t.quantity desc, t.revenue_kurus desc)
      from (
        select v.product_id, min(oi.product_name_snapshot) as name,
               sum(oi.quantity)::int as quantity, sum(oi.quantity * oi.unit_price_kurus)::int as revenue_kurus
        from public.order_items oi
        join paid on paid.id = oi.order_id
        left join public.product_variants v on v.id = oi.variant_id
        group by v.product_id
        order by 3 desc, 4 desc
        limit 5
      ) t
    ), '[]'::jsonb),
    'todo', jsonb_build_object(
      'orders_to_ship', (select count(*) from public.orders where status = 'preparing'),
      'open_returns', (select count(*) from public.returns where status in ('requested', 'received')),
      'pending_reviews', (select count(*) from public.reviews where status = 'pending'),
      'low_stock_variants', (
        select count(*) from public.product_variants v
        where v.is_active and v.stock_qty <= (select low_stock_threshold from public.store_settings limit 1)
      )
    )
  ) into result;
  return result;
end $$;

-- ---------------------------------------------------------------------
-- Sipariş işlemleri (spec §11 "Siparişler")
-- ---------------------------------------------------------------------

-- Kargoya ver: takip no girilince müşteriye bildirim otomatik gider.
create or replace function public.admin_ship_order(p_order_id uuid, p_carrier text, p_tracking_no text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  o public.orders;
  v_carrier text := btrim(coalesce(p_carrier, ''));
  v_tracking text := upper(btrim(coalesce(p_tracking_no, '')));
begin
  perform public.require_staff('admin', 'warehouse');
  if char_length(v_carrier) not between 2 and 60 then raise exception 'invalid_carrier' using errcode = 'P0001'; end if;
  if v_tracking !~ '^[A-Z0-9-]{6,40}$' then raise exception 'invalid_tracking_no' using errcode = 'P0001'; end if;

  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'order_not_found' using errcode = 'P0001'; end if;
  if o.status <> 'preparing' or o.payment_status <> 'paid' then
    raise exception 'order_not_shippable' using errcode = 'P0001';
  end if;

  update public.shipments set
    carrier = v_carrier, tracking_no = v_tracking, status = 'shipped', shipped_at = now(),
    events = events || jsonb_build_array(jsonb_build_object('status', 'shipped', 'at', now()))
  where id = (select id from public.shipments where order_id = o.id order by shipped_at nulls first limit 1);
  if not found then
    insert into public.shipments (order_id, carrier, tracking_no, status, shipped_at, events)
    values (o.id, v_carrier, v_tracking, 'shipped', now(),
            jsonb_build_array(jsonb_build_object('status', 'shipped', 'at', now())));
  end if;

  update public.orders set status = 'shipped' where id = o.id;
  perform public.notify(o.user_id, 'order_shipped', 'Siparişin yola çıktı',
    'Sipariş no ' || o.order_no || ' kargoya verildi. Takip: ' || v_tracking,
    jsonb_build_object('order_id', o.id, 'tracking_no', v_tracking));
end $$;

create or replace function public.admin_mark_delivered(p_order_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  o public.orders;
begin
  perform public.require_staff('admin', 'warehouse');
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'order_not_found' using errcode = 'P0001'; end if;
  if o.status <> 'shipped' then raise exception 'order_not_shipped' using errcode = 'P0001'; end if;

  update public.shipments set
    status = 'delivered', delivered_at = now(),
    events = events || jsonb_build_array(jsonb_build_object('status', 'delivered', 'at', now()))
  where order_id = o.id and status <> 'delivered';
  update public.orders set status = 'delivered' where id = o.id;
  perform public.notify(o.user_id, 'order_delivered', 'Siparişin teslim edildi',
    'Ürünlerini değerlendirmek ister misin?', jsonb_build_object('order_id', o.id));
end $$;

-- İptal: yalnızca kargoya verilmeden önce. Ödenmişse stok geri eklenir ve iade kaydı düşülür.
-- TODO(spec): Gerçek ödeme sağlayıcısında iade (refund) çağrısı Edge Function üzerinden yapılır.
create or replace function public.admin_cancel_order(p_order_id uuid, p_reason text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  o public.orders;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  perform public.require_staff('admin', 'support');
  if v_reason is null then raise exception 'reason_required' using errcode = 'P0001'; end if;
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'order_not_found' using errcode = 'P0001'; end if;
  if o.status not in ('awaiting_payment', 'preparing') then
    raise exception 'order_not_cancellable' using errcode = 'P0001';
  end if;

  if o.payment_status = 'paid' then
    update public.product_variants v set stock_qty = v.stock_qty + s.q
    from (select variant_id, sum(quantity) q from public.order_items
          where order_id = o.id and variant_id is not null group by variant_id) s
    where v.id = s.variant_id;
    update public.products p set sold_count = greatest(0, p.sold_count - s.q)
    from (select v.product_id, sum(oi.quantity) q from public.order_items oi
          join public.product_variants v on v.id = oi.variant_id where oi.order_id = o.id group by v.product_id) s
    where p.id = s.product_id;
  end if;

  update public.orders set
    status = 'cancelled',
    cancel_reason = v_reason,
    payment_status = case when o.payment_status = 'paid' then 'refunded'::public.payment_status else payment_status end
  where id = o.id;
  delete from public.shipments where order_id = o.id and status = 'preparing';

  perform public.notify(o.user_id, 'order_cancelled', 'Siparişin iptal edildi',
    case when o.payment_status = 'paid'
      then 'Sipariş no ' || o.order_no || ' iptal edildi. Ödemen kartına iade edilecek.'
      else 'Sipariş no ' || o.order_no || ' iptal edildi.' end,
    jsonb_build_object('order_id', o.id));
end $$;

-- ---------------------------------------------------------------------
-- İade işlemleri: onayla / reddet / teslim alındı (stok geri eklenir) / ödeme iadesi
-- ---------------------------------------------------------------------
create or replace function public.admin_update_return(
  p_return_id uuid,
  p_action text,
  p_note text default null,
  p_refund_kurus int default null
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  r public.returns;
  o public.orders;
  next_status public.return_status;
  max_refund int;
  total_qty int;
  returned_qty int;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if p_action = 'mark_received' then
    perform public.require_staff('admin', 'warehouse', 'support');
  else
    perform public.require_staff('admin', 'support');
  end if;

  select * into r from public.returns where id = p_return_id for update;
  if not found then raise exception 'return_not_found' using errcode = 'P0001'; end if;
  select * into o from public.orders where id = r.order_id for update;

  next_status := case
    when p_action = 'approve' and r.status = 'requested' then 'approved'
    when p_action = 'reject' and r.status = 'requested' then 'rejected'
    when p_action = 'mark_received' and r.status in ('approved', 'in_transit') then 'received'
    when p_action = 'refund' and r.status = 'received' then 'refunded'
  end::public.return_status;
  if next_status is null then raise exception 'invalid_return_transition' using errcode = 'P0001'; end if;
  if next_status = 'rejected' and v_note is null then raise exception 'reason_required' using errcode = 'P0001'; end if;

  if next_status = 'refunded' then
    select coalesce(sum(oi.unit_price_kurus * ri.quantity), 0) into max_refund
    from public.return_items ri join public.order_items oi on oi.id = ri.order_item_id
    where ri.return_id = r.id;
    if p_refund_kurus is not null and (p_refund_kurus < 0 or p_refund_kurus > max_refund) then
      raise exception 'invalid_refund_amount' using errcode = 'P0001';
    end if;
  end if;

  update public.returns set
    status = next_status,
    staff_note = coalesce(v_note, staff_note),
    refund_kurus = case when next_status = 'refunded' then coalesce(p_refund_kurus, max_refund) else refund_kurus end,
    events = events || jsonb_build_array(jsonb_build_object('status', next_status, 'at', now()))
  where id = r.id;

  if next_status = 'received' then
    update public.product_variants v set stock_qty = v.stock_qty + s.q
    from (select oi.variant_id, sum(ri.quantity) q from public.return_items ri
          join public.order_items oi on oi.id = ri.order_item_id
          where ri.return_id = r.id and oi.variant_id is not null group by oi.variant_id) s
    where v.id = s.variant_id;
  elsif next_status = 'approved' then
    perform public.notify(o.user_id, 'return_approved', 'İade talebin onaylandı',
      'İade kodun: ' || r.return_code, jsonb_build_object('order_id', o.id, 'return_id', r.id));
  elsif next_status = 'rejected' then
    update public.orders set status = 'delivered' where id = o.id and status = 'return_in_progress';
    perform public.notify(o.user_id, 'return_rejected', 'İade talebin reddedildi',
      v_note, jsonb_build_object('order_id', o.id, 'return_id', r.id));
  elsif next_status = 'refunded' then
    select coalesce(sum(quantity), 0) into total_qty from public.order_items where order_id = o.id;
    select coalesce(sum(ri.quantity), 0) into returned_qty
    from public.return_items ri join public.returns rr on rr.id = ri.return_id
    where rr.order_id = o.id and rr.status = 'refunded';
    update public.orders set
      status = case when returned_qty >= total_qty then 'returned'::public.order_status else 'delivered'::public.order_status end,
      payment_status = case when returned_qty >= total_qty then 'refunded'::public.payment_status else 'partially_refunded'::public.payment_status end
    where id = o.id;
    perform public.notify(o.user_id, 'return_refunded', 'İaden tamamlandı',
      'İade tutarı kartına aktarıldı.', jsonb_build_object('order_id', o.id, 'return_id', r.id));
  end if;
end $$;

-- ---------------------------------------------------------------------
-- Stok (spec §11 "Stok"): toplu güncelleme SKU ile, tek işlemde (biri hatalıysa hiçbiri yazılmaz).
-- Stok 0'dan yukarı çıkınca "stok gelince" bildirimi gider (spec §10).
-- p_items: [{ "sku": "...", "stock_qty": 12 }]
-- ---------------------------------------------------------------------
create or replace function public.admin_bulk_set_stock(p_items jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  missing text[];
  changed int;
  alerted int;
begin
  perform public.require_staff('admin', 'editor', 'warehouse');
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'no_items' using errcode = 'P0001';
  end if;
  if jsonb_array_length(p_items) > 5000 then raise exception 'too_many_items' using errcode = 'P0001'; end if;
  if exists (
    select 1 from jsonb_array_elements(p_items) e
    where jsonb_typeof(e -> 'stock_qty') <> 'number' or (e ->> 'stock_qty')::numeric <> floor((e ->> 'stock_qty')::numeric)
       or (e ->> 'stock_qty')::numeric < 0 or (e ->> 'stock_qty')::numeric > 100000
  ) then
    raise exception 'invalid_stock_qty' using errcode = 'P0001';
  end if;

  select array_agg(e ->> 'sku') into missing
  from jsonb_array_elements(p_items) e
  where not exists (select 1 from public.product_variants v where v.sku = e ->> 'sku');
  if missing is not null then
    raise exception 'unknown_sku' using errcode = 'P0001', detail = array_to_string(missing[1:20], ', ');
  end if;

  with req as (
    select distinct on (e ->> 'sku') e ->> 'sku' as sku, (e ->> 'stock_qty')::int as qty
    from jsonb_array_elements(p_items) with ordinality as x(e, n) order by e ->> 'sku', n desc
  ),
  upd as (
    update public.product_variants v set stock_qty = req.qty
    from req where v.sku = req.sku and v.stock_qty is distinct from req.qty
    returning v.id, v.product_id, v.size, v.stock_qty,
              (select old.stock_qty from public.product_variants old where old.id = v.id) as before_qty
  ),
  restocked as (
    select upd.id, upd.size, p.name, p.slug from upd join public.products p on p.id = upd.product_id
    where upd.before_qty = 0 and upd.stock_qty > 0 and p.is_active
  ),
  sent as (
    insert into public.notifications (user_id, type, title, body, payload)
    select sa.user_id, 'back_in_stock', 'Beklediğin ürün yeniden stokta',
           r.name || ' (' || r.size || ') yeniden stokta.',
           jsonb_build_object('product_slug', r.slug, 'variant_id', r.id)
    from restocked r join public.stock_alerts sa on sa.variant_id = r.id and sa.notified_at is null
    returning (payload ->> 'variant_id')::uuid as variant_id, user_id
  ),
  marked as (
    update public.stock_alerts sa set notified_at = now()
    from sent where sa.variant_id = sent.variant_id and sa.user_id = sent.user_id
    returning 1
  )
  select (select count(*) from upd), (select count(*) from marked) into changed, alerted;

  return jsonb_build_object('updated', changed, 'stock_alerts_sent', alerted);
end $$;

-- ---------------------------------------------------------------------
-- Katalog CSV içe aktarma (spec §11 "toplu düzenleme"). Satırlar panelde @tuny/domain
-- şemalarıyla doğrulanır; burada iş kuralları yeniden kontrol edilir ve hepsi tek işlemde yazılır.
-- Ürün slug ile, renk (ürün, ad, desen) ile, varyant SKU ile eşleşir (upsert).
-- ---------------------------------------------------------------------
create or replace function public.admin_import_catalog(p_products jsonb, p_variants jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  bad text[];
  n_products int := 0;
  n_variants int := 0;
begin
  perform public.require_staff('admin', 'editor');
  p_products := coalesce(p_products, '[]'::jsonb);
  p_variants := coalesce(p_variants, '[]'::jsonb);
  if jsonb_typeof(p_products) <> 'array' or jsonb_typeof(p_variants) <> 'array' then
    raise exception 'invalid_payload' using errcode = 'P0001';
  end if;
  if jsonb_array_length(p_products) + jsonb_array_length(p_variants) = 0 then
    raise exception 'no_items' using errcode = 'P0001';
  end if;

  select array_agg(distinct e ->> 'category_slug') into bad
  from jsonb_array_elements(p_products) e
  where not exists (select 1 from public.categories c where c.slug = e ->> 'category_slug');
  if bad is not null then
    raise exception 'unknown_category' using errcode = 'P0001', detail = array_to_string(bad, ', ');
  end if;

  insert into public.products (
    slug, name, description, category_id, price_kurus, compare_at_kurus, fabric_composition,
    closure_type, has_cords, wash_temp_c, care_codes, fit_type, usage_warning, safety_tags,
    gender, origin_country, is_active
  )
  select e ->> 'slug', e ->> 'name', e ->> 'description',
         (select id from public.categories c where c.slug = e ->> 'category_slug'),
         (e ->> 'price')::int, (e ->> 'compare_at_price')::int, e ->> 'fabric_composition',
         (e ->> 'closure_type')::public.closure_type, (e ->> 'has_cords')::boolean, (e ->> 'wash_temp_c')::smallint,
         array(select jsonb_array_elements_text(e -> 'care_codes')),
         (e ->> 'fit_type')::public.fit_type, e ->> 'usage_warning',
         array(select jsonb_array_elements_text(e -> 'safety_tags')),
         (e ->> 'gender')::public.product_gender, e ->> 'origin_country', (e ->> 'is_active')::boolean
  from jsonb_array_elements(p_products) e
  on conflict (slug) do update set
    name = excluded.name, description = excluded.description, category_id = excluded.category_id,
    price_kurus = excluded.price_kurus, compare_at_kurus = excluded.compare_at_kurus,
    fabric_composition = excluded.fabric_composition, closure_type = excluded.closure_type,
    has_cords = excluded.has_cords, wash_temp_c = excluded.wash_temp_c, care_codes = excluded.care_codes,
    fit_type = excluded.fit_type, usage_warning = excluded.usage_warning, safety_tags = excluded.safety_tags,
    gender = excluded.gender, origin_country = excluded.origin_country, is_active = excluded.is_active;
  get diagnostics n_products = row_count;

  select array_agg(distinct e ->> 'product_slug') into bad
  from jsonb_array_elements(p_variants) e
  where not exists (select 1 from public.products p where p.slug = e ->> 'product_slug');
  if bad is not null then
    raise exception 'unknown_product' using errcode = 'P0001', detail = array_to_string(bad, ', ');
  end if;

  -- Renkler: unique (product_id, name, pattern) NULL deseni eşit saymaz; bu yüzden ON CONFLICT
  -- yerine NULL'a duyarlı (is not distinct from) eşleştirme yapılır.
  create temp table _import_colors on commit drop as
  select distinct on (p.id, e ->> 'color_name', e ->> 'pattern')
         p.id as product_id, e ->> 'color_name' as name, upper(e ->> 'color_hex') as hex, e ->> 'pattern' as pattern
  from jsonb_array_elements(p_variants) e join public.products p on p.slug = e ->> 'product_slug';

  update public.product_colors c set hex = ic.hex
  from _import_colors ic
  where c.product_id = ic.product_id and c.name = ic.name and c.pattern is not distinct from ic.pattern
    and c.hex is distinct from ic.hex;

  insert into public.product_colors (product_id, name, hex, pattern)
  select ic.product_id, ic.name, ic.hex, ic.pattern from _import_colors ic
  where not exists (
    select 1 from public.product_colors c
    where c.product_id = ic.product_id and c.name = ic.name and c.pattern is not distinct from ic.pattern
  );
  drop table _import_colors;

  insert into public.product_variants (product_id, color_id, sku, size, price_override_kurus, stock_qty,
                                       chest_cm, length_cm, sleeve_cm)
  select p.id,
         (select c.id from public.product_colors c
          where c.product_id = p.id and c.name = e ->> 'color_name' and c.pattern is not distinct from e ->> 'pattern'
          order by c.sort_order limit 1),
         e ->> 'sku', (e ->> 'size_code')::public.size_code, (e ->> 'price_override')::int, (e ->> 'stock_qty')::int,
         (e ->> 'chest_cm')::numeric, (e ->> 'length_cm')::numeric, (e ->> 'sleeve_cm')::numeric
  from jsonb_array_elements(p_variants) e join public.products p on p.slug = e ->> 'product_slug'
  on conflict (sku) do update set
    color_id = excluded.color_id, size = excluded.size, price_override_kurus = excluded.price_override_kurus,
    stock_qty = excluded.stock_qty, chest_cm = excluded.chest_cm, length_cm = excluded.length_cm,
    sleeve_cm = excluded.sleeve_cm;
  get diagnostics n_variants = row_count;

  return jsonb_build_object('products', n_products, 'variants', n_variants);
end $$;

-- ---------------------------------------------------------------------
-- Müşteriler (spec §11): liste rıza durumuyla; her erişim denetim kaydına yazılır.
-- E-posta auth.users'tadır; RLS ile istemciye açılmaz, yalnızca bu fonksiyonla okunur.
-- ---------------------------------------------------------------------
create or replace function public.admin_list_customers(p_search text default null, p_limit int default 50, p_offset int default 0)
returns table (
  id uuid,
  email text,
  full_name text,
  created_at timestamptz,
  kvkk_accepted boolean,
  marketing_consent boolean,
  order_count bigint,
  total_spent_kurus bigint,
  total_count bigint
)
language plpgsql security definer set search_path = ''
as $$
declare
  q text := nullif(btrim(coalesce(p_search, '')), '');
begin
  perform public.require_staff('admin', 'support');
  if p_limit not between 1 and 200 or p_offset < 0 then raise exception 'invalid_range' using errcode = 'P0001'; end if;
  perform public.log_pii_access('customers', null,
    jsonb_build_object('search', q is not null, 'limit', p_limit, 'offset', p_offset));

  return query
  select u.id, u.email::text, pr.full_name, u.created_at,
         pr.kvkk_consent_at is not null, pr.marketing_consent_at is not null,
         coalesce(st.cnt, 0), coalesce(st.spent, 0),
         count(*) over ()
  from auth.users u
  left join public.profiles pr on pr.id = u.id
  left join lateral (
    select count(*) cnt, sum(o.grand_total_kurus) filter (where o.payment_status in ('paid', 'partially_refunded')) spent
    from public.orders o where o.user_id = u.id
  ) st on true
  where q is null or u.email ilike '%' || q || '%' or pr.full_name ilike '%' || q || '%'
  order by u.created_at desc
  limit p_limit offset p_offset;
end $$;

create or replace function public.admin_get_customer(p_user_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  result jsonb;
begin
  perform public.require_staff('admin', 'support');
  select jsonb_build_object(
    'id', u.id,
    'email', u.email,
    'full_name', pr.full_name,
    'created_at', u.created_at,
    'kvkk_consent_at', pr.kvkk_consent_at,
    'marketing_consent', pr.marketing_consent_at is not null,
    -- Çocuk profilleri personele hiç gösterilmez, var/yok bilgisi dahil (spec §9).
    'consents', coalesce((
      select jsonb_agg(jsonb_build_object('type', ce.consent, 'granted', ce.granted, 'at', ce.created_at) order by ce.created_at desc)
      from public.consent_events ce where ce.user_id = u.id
    ), '[]'::jsonb),
    'orders', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', o.id, 'order_no', o.order_no, 'status', o.status, 'payment_status', o.payment_status,
        'grand_total_kurus', o.grand_total_kurus, 'created_at', o.created_at) order by o.created_at desc)
      from public.orders o where o.user_id = u.id
    ), '[]'::jsonb)
  ) into result
  from auth.users u left join public.profiles pr on pr.id = u.id
  where u.id = p_user_id;

  if result is null then raise exception 'customer_not_found' using errcode = 'P0001'; end if;
  perform public.log_pii_access('customer', p_user_id::text, null);
  return result;
end $$;

-- Sipariş detayında adres (kişisel veri) görüntüleme de denetim kaydına yazılır.
create or replace function public.admin_get_order(p_order_id uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  result jsonb;
begin
  perform public.require_staff('admin', 'warehouse', 'support');
  select jsonb_build_object(
    'order', to_jsonb(o) - 'guest_access_token' - 'idempotency_key',
    'customer_email', coalesce(u.email, o.guest_email::text),
    'items', coalesce((select jsonb_agg(to_jsonb(oi) order by oi.product_name_snapshot) from public.order_items oi where oi.order_id = o.id), '[]'::jsonb),
    'shipments', coalesce((select jsonb_agg(to_jsonb(s)) from public.shipments s where s.order_id = o.id), '[]'::jsonb),
    'returns', coalesce((
      select jsonb_agg(to_jsonb(r) || jsonb_build_object('items', (
        select jsonb_agg(jsonb_build_object('order_item_id', ri.order_item_id, 'quantity', ri.quantity))
        from public.return_items ri where ri.return_id = r.id)) order by r.requested_at desc)
      from public.returns r where r.order_id = o.id
    ), '[]'::jsonb)
  ) into result
  from public.orders o left join auth.users u on u.id = o.user_id
  where o.id = p_order_id;

  if result is null then raise exception 'order_not_found' using errcode = 'P0001'; end if;
  perform public.log_pii_access('order', p_order_id::text, null);
  return result;
end $$;

-- ---------------------------------------------------------------------
-- Personel rolleri: yalnızca yönetici; e-posta ile atanır. Kendi yönetici rolünü kaldıramaz
-- (panelin yöneticisiz kalmasını önler).
-- ---------------------------------------------------------------------
create or replace function public.admin_set_staff_role(p_email text, p_role public.staff_role, p_granted boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  target uuid;
begin
  perform public.require_staff('admin');
  select id into target from auth.users where lower(email) = lower(btrim(p_email));
  if target is null then raise exception 'user_not_found' using errcode = 'P0001'; end if;
  if p_granted then
    insert into public.staff_roles (user_id, role) values (target, p_role) on conflict do nothing;
  else
    if target = auth.uid() and p_role = 'admin' then
      raise exception 'cannot_remove_own_admin' using errcode = 'P0001';
    end if;
    delete from public.staff_roles where user_id = target and role = p_role;
  end if;
end $$;

create or replace function public.admin_list_staff()
returns table (user_id uuid, email text, roles public.staff_role[])
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_staff('admin');
  return query
  select sr.user_id, u.email::text, array_agg(sr.role order by sr.role)
  from public.staff_roles sr join auth.users u on u.id = sr.user_id
  group by sr.user_id, u.email order by u.email;
end $$;

-- ---------------------------------------------------------------------
-- Yetkiler: yeni fonksiyonlar yalnızca giriş yapmış kullanıcıya açık; içeride rol kontrolü var.
-- ---------------------------------------------------------------------
do $$
declare f text;
begin
  foreach f in array array[
    'public.admin_dashboard(int)',
    'public.admin_ship_order(uuid, text, text)',
    'public.admin_mark_delivered(uuid)',
    'public.admin_cancel_order(uuid, text)',
    'public.admin_update_return(uuid, text, text, int)',
    'public.admin_bulk_set_stock(jsonb)',
    'public.admin_import_catalog(jsonb, jsonb)',
    'public.admin_list_customers(text, int, int)',
    'public.admin_get_customer(uuid)',
    'public.admin_get_order(uuid)',
    'public.admin_set_staff_role(text, public.staff_role, boolean)',
    'public.admin_list_staff()',
    'public.my_staff_roles()'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
grant execute on function public.require_staff(public.staff_role[]) to authenticated;

-- ---------------------------------------------------------------------
-- Ürün görselleri deposu: herkese açık okuma, yalnızca içerik ekibi yazar.
-- (Yerel test ortamında storage şeması yok; yalnızca Supabase'de oluşturulur.)
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('product-images', 'product-images', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
    on conflict (id) do nothing;
    execute $p$create policy product_images_staff_insert on storage.objects for insert to authenticated
      with check (bucket_id = 'product-images' and public.has_staff_role('admin', 'editor'))$p$;
    execute $p$create policy product_images_staff_update on storage.objects for update to authenticated
      using (bucket_id = 'product-images' and public.has_staff_role('admin', 'editor'))$p$;
    execute $p$create policy product_images_staff_delete on storage.objects for delete to authenticated
      using (bucket_id = 'product-images' and public.has_staff_role('admin', 'editor'))$p$;
  end if;
end $$;
