-- =====================================================================
-- Faz 4 · Sipariş sonrası: detay, kargo takibi (demo), iade, değerlendirme, misafir sorgusu
-- (spec §5.9, §5.10, §10, §1.2)
-- =====================================================================

alter table public.returns add column events jsonb not null default '[]';
alter table public.orders add column review_requested_at timestamptz;

-- Demo: kargo/iade adımları bu aralıkla ilerler (spec §1.2 "takip adımları örnek verilerle simüle edilir").
-- TODO(spec): Gerçek kargo entegrasyonunda adımlar kargo firmasının webhook'u ile gelir.
alter table public.store_settings add column demo_step_seconds integer not null default 120 check (demo_step_seconds > 0);

-- Sipariş sahipliği: giriş yapmış kullanıcı veya misafir erişim anahtarı
create or replace function public.can_access_order(o public.orders, p_token uuid)
returns boolean
language sql stable
set search_path = ''
as $$
  select (o.user_id is not null and o.user_id = auth.uid())
      or (o.user_id is null and p_token is not null and o.guest_access_token = p_token);
$$;

create or replace function public.notify(p_user uuid, p_type text, p_title text, p_body text, p_payload jsonb)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, type, title, body, payload)
  select p_user, p_type, p_title, p_body, p_payload where p_user is not null;
$$;

-- ---------------------------------------------------------------------
-- Demo ilerletme: ödeme anından itibaren her adım `demo_step_seconds` sonra gerçekleşir.
-- Durum değişiklikleri zorunlu bildirimleri üretir (spec §10).
-- ---------------------------------------------------------------------
create or replace function public.advance_demo_order(p_order_id uuid, p_access_token uuid default null)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  o public.orders;
  sh public.shipments;
  r public.returns;
  step interval;
  target int;
  steps text[] := array['preparing', 'shipped', 'out_for_delivery', 'delivered'];
  rsteps text[] := array['requested', 'approved', 'in_transit', 'received', 'refunded'];
  i int;
  cur int;
  ev_at timestamptz;
  total_qty int;
  returned_qty int;
begin
  if (select payment_mode from public.store_settings limit 1) <> 'simulated' then return; end if;
  select * into o from public.orders where id = p_order_id for update;
  if not found or not public.can_access_order(o, p_access_token) or o.payment_status not in ('paid', 'refunded', 'partially_refunded') then
    return;
  end if;
  step := make_interval(secs => (select demo_step_seconds from public.store_settings limit 1));

  -- Kargo
  select * into sh from public.shipments where order_id = o.id order by shipped_at nulls first limit 1 for update;
  if found and sh.status <> 'delivered' then
    target := least(4, 1 + floor(extract(epoch from (now() - o.paid_at)) / extract(epoch from step))::int);
    cur := array_position(steps, sh.status::text);
    for i in (cur + 1) .. target loop
      ev_at := o.paid_at + step * (i - 1);
      update public.shipments set
        status = steps[i]::public.shipment_status,
        events = events || jsonb_build_array(jsonb_build_object('status', steps[i], 'at', ev_at)),
        tracking_no = coalesce(tracking_no, case when i >= 2 then 'YK' || lpad((abs(hashtext(o.id::text)) % 1000000000)::text, 10, '0') end),
        shipped_at = case when i = 2 then ev_at else shipped_at end,
        delivered_at = case when i = 4 then ev_at else delivered_at end
      where id = sh.id;

      if steps[i] = 'shipped' then
        update public.orders set status = 'shipped' where id = o.id and status = 'preparing';
        perform public.notify(o.user_id, 'order_shipped', 'Siparişin yola çıktı',
          'Sipariş no ' || o.order_no || ' kargoya verildi.', jsonb_build_object('order_id', o.id));
      elsif steps[i] = 'delivered' then
        update public.orders set status = 'delivered' where id = o.id and status in ('preparing', 'shipped');
        perform public.notify(o.user_id, 'order_delivered', 'Siparişin teslim edildi',
          'Ürünlerini değerlendirmek ister misin?', jsonb_build_object('order_id', o.id));
        -- TODO(spec): §5.9 "değerlendirme çağrısı teslimden 3–7 gün sonra, bir kez". Demoda teslimle birlikte.
        if o.review_requested_at is null then
          update public.orders set review_requested_at = now() where id = o.id;
          perform public.notify(o.user_id, 'review_request', 'Ürünü değerlendir',
            'Bedeni nasıl oldu? Deneyimin diğer ebeveynlere yol gösterir.', jsonb_build_object('order_id', o.id));
        end if;
      end if;
    end loop;
  end if;

  -- İadeler
  for r in select * from public.returns where order_id = o.id and status not in ('refunded', 'rejected') for update loop
    target := least(5, 1 + floor(extract(epoch from (now() - r.requested_at)) / extract(epoch from step))::int);
    cur := array_position(rsteps, r.status::text);
    for i in (cur + 1) .. target loop
      ev_at := r.requested_at + step * (i - 1);
      update public.returns set
        status = rsteps[i]::public.return_status,
        events = events || jsonb_build_array(jsonb_build_object('status', rsteps[i], 'at', ev_at)),
        return_tracking_no = coalesce(return_tracking_no, case when i >= 3 then 'YKI' || lpad((abs(hashtext(r.id::text)) % 1000000000)::text, 9, '0') end)
      where id = r.id;
      if rsteps[i] = 'approved' then
        perform public.notify(o.user_id, 'return_approved', 'İade talebin onaylandı',
          'İade kodun: ' || r.return_code, jsonb_build_object('order_id', o.id, 'return_id', r.id));
      elsif rsteps[i] = 'refunded' then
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
    end loop;
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Sipariş detayı (spec §5.9)
-- ---------------------------------------------------------------------
create or replace function public.get_order_detail(p_order_id uuid, p_access_token uuid default null)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  o public.orders;
begin
  select * into o from public.orders where id = p_order_id;
  if not found or not public.can_access_order(o, p_access_token) then return null; end if;

  return jsonb_build_object(
    'order_id', o.id, 'order_no', o.order_no, 'status', o.status, 'payment_status', o.payment_status,
    'created_at', o.created_at, 'paid_at', o.paid_at,
    'subtotal', o.subtotal_kurus, 'discount', o.discount_kurus, 'shipping', o.shipping_kurus, 'grand_total', o.grand_total_kurus,
    'coupon_code', o.coupon_code, 'installments', o.installments, 'payment_method', o.payment_method,
    'card_last4', (select pa.card_last4 from public.payment_attempts pa where pa.order_id = o.id and pa.outcome = 'success' order by pa.id desc limit 1),
    'address', o.shipping_address_snapshot, 'is_gift', o.is_gift, 'gift_note', o.gift_note,
    'guest_email', o.guest_email,
    'estimated_from', o.estimated_delivery_from, 'estimated_to', o.estimated_delivery_to,
    'items', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', oi.id, 'name', oi.product_name_snapshot, 'size', oi.size, 'color', oi.color, 'sku', oi.sku,
        'qty', oi.quantity, 'unit_price', oi.unit_price_kurus,
        'product_slug', p.slug, 'art_kind', coalesce(substring(c.slug from '(body|tulum|sweatshirt|pantolon|elbise|mont|pijama|t-shirt|sapka|corap|bandana|battaniye)$'), case when c.slug like '%set%' then 'set' end, 'body'),
        'color_hex', pc.hex,
        'returned_qty', (select coalesce(sum(ri.quantity), 0) from public.return_items ri join public.returns rr on rr.id = ri.return_id
                         where ri.order_item_id = oi.id and rr.status <> 'rejected'),
        'reviewed', exists (select 1 from public.reviews rv where rv.user_id = auth.uid() and rv.product_id = p.id)
      ) order by oi.product_name_snapshot), '[]')
      from public.order_items oi
      left join public.product_variants v on v.id = oi.variant_id
      left join public.products p on p.id = v.product_id
      left join public.categories c on c.id = p.category_id
      left join public.product_colors pc on pc.id = v.color_id
      where oi.order_id = o.id
    ),
    'shipment', (
      select jsonb_build_object('carrier', s.carrier, 'tracking_no', s.tracking_no, 'status', s.status,
        'events', s.events, 'delivered_at', s.delivered_at)
      from public.shipments s where s.order_id = o.id limit 1
    ),
    'returns', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', r.id, 'status', r.status, 'reason', r.reason, 'return_code', r.return_code,
        'return_tracking_no', r.return_tracking_no, 'refund', r.refund_kurus, 'events', r.events,
        'requested_at', r.requested_at,
        'items', (select coalesce(jsonb_agg(jsonb_build_object('order_item_id', ri.order_item_id, 'qty', ri.quantity)), '[]')
                  from public.return_items ri where ri.return_id = r.id)
      ) order by r.requested_at desc), '[]')
      from public.returns r where r.order_id = o.id
    ),
    'return_window_days', (select return_window_days from public.store_settings limit 1)
  );
end $$;

-- ---------------------------------------------------------------------
-- İade talebi (spec §5.10). Kurallar: teslim edilmiş, süre içinde, açık iade yok,
-- adet sınırı, hasarlıda fotoğraf. İade kargosu ücretsiz (§18).
-- TODO(spec): Hijyen gerektiren ürün kategorileri (§18) tanımlanınca burada hariç tutulacak.
-- ---------------------------------------------------------------------
create or replace function public.request_return(
  p_order_id uuid,
  p_items jsonb,
  p_reason public.return_reason,
  p_access_token uuid default null,
  p_note text default null,
  p_photo_urls text[] default '{}'
)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  o public.orders;
  delivered timestamptz;
  window_days int;
  ret public.returns;
  refund int;
  bad int;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found or not public.can_access_order(o, p_access_token) then
    raise exception 'order_not_found' using errcode = 'P0001';
  end if;

  select s.delivered_at into delivered from public.shipments s where s.order_id = o.id and s.status = 'delivered' limit 1;
  if delivered is null then raise exception 'not_delivered' using errcode = 'P0001'; end if;
  select return_window_days into window_days from public.store_settings limit 1;
  if now() > delivered + make_interval(days => window_days) then
    raise exception 'window_expired' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.returns where order_id = o.id and status in ('requested', 'approved', 'in_transit', 'received')) then
    raise exception 'return_open' using errcode = 'P0001';
  end if;
  if p_reason = 'damaged' and cardinality(coalesce(p_photo_urls, '{}')) = 0 then
    raise exception 'photo_required' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'no_items' using errcode = 'P0001';
  end if;

  -- Her kalem bu siparişe ait olmalı ve iade edilebilir adedi aşmamalı.
  with req as (
    select (e ->> 'order_item_id')::uuid as id, (e ->> 'qty')::int as qty from jsonb_array_elements(p_items) e
  )
  select count(*) into bad
  from req
  left join public.order_items oi on oi.id = req.id and oi.order_id = o.id
  where oi.id is null or req.qty < 1 or req.qty > oi.quantity - (
    select coalesce(sum(ri.quantity), 0) from public.return_items ri join public.returns rr on rr.id = ri.return_id
    where ri.order_item_id = oi.id and rr.status <> 'rejected');
  if bad > 0 then raise exception 'invalid_items' using errcode = 'P0001'; end if;

  select coalesce(sum(oi.unit_price_kurus * (e ->> 'qty')::int), 0) into refund
  from jsonb_array_elements(p_items) e join public.order_items oi on oi.id = (e ->> 'order_item_id')::uuid;

  insert into public.returns (order_id, reason, note, photo_urls, return_code, refund_kurus, events)
  values (o.id, p_reason, nullif(btrim(coalesce(p_note, '')), ''), coalesce(p_photo_urls, '{}'),
          'IADE-' || upper(substr(md5(o.id::text || clock_timestamp()::text), 1, 8)), refund,
          jsonb_build_array(jsonb_build_object('status', 'requested', 'at', now())))
  returning * into ret;

  insert into public.return_items (return_id, order_item_id, quantity)
  select ret.id, (e ->> 'order_item_id')::uuid, (e ->> 'qty')::int from jsonb_array_elements(p_items) e;

  update public.orders set status = 'return_in_progress' where id = o.id;
  perform public.notify(o.user_id, 'return_requested', 'İade talebin alındı', 'İade kodun: ' || ret.return_code,
    jsonb_build_object('order_id', o.id, 'return_id', ret.id));

  return jsonb_build_object('return_id', ret.id, 'return_code', ret.return_code, 'refund', ret.refund_kurus);
end $$;

-- ---------------------------------------------------------------------
-- Değerlendirme (spec §1.1, §5.5, §5.9). Moderasyon için "pending" düşer (spec §11).
-- Kullanıcının teslim alınmış siparişinde ürün varsa "doğrulanmış satın alma".
-- ---------------------------------------------------------------------
create or replace function public.submit_review(
  p_product_slug text,
  p_rating integer,
  p_body text,
  p_fit public.fit_feedback,
  p_title text default null,
  p_size public.size_code default null,
  p_child_height_cm numeric default null,
  p_child_weight_kg numeric default null
)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  pid uuid;
  verified boolean;
  rid uuid;
begin
  if uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  select id into pid from public.products where slug = p_product_slug and is_active;
  if pid is null then raise exception 'product_not_found' using errcode = 'P0001'; end if;
  if exists (select 1 from public.reviews where user_id = uid and product_id = pid) then
    raise exception 'already_reviewed' using errcode = 'P0001';
  end if;
  if p_rating not between 1 and 5 or char_length(coalesce(p_body, '')) < 10 then
    raise exception 'invalid_review' using errcode = 'P0001';
  end if;
  select exists (
    select 1 from public.orders o
    join public.order_items oi on oi.order_id = o.id
    join public.product_variants v on v.id = oi.variant_id
    where o.user_id = uid and v.product_id = pid and o.status in ('delivered', 'return_in_progress', 'returned')
  ) into verified;

  insert into public.reviews (product_id, user_id, rating, title, body, size, fit_feedback,
    child_height_cm, child_weight_kg, is_verified_purchase, status)
  values (pid, uid, p_rating, nullif(btrim(coalesce(p_title, '')), ''), btrim(p_body), p_size, p_fit,
    p_child_height_cm, p_child_weight_kg, verified, 'pending')
  returning id into rid;
  return rid;
end $$;

-- ---------------------------------------------------------------------
-- Misafir sipariş sorgusu: sipariş no + e-posta → erişim anahtarı.
-- TODO(spec): Kaba kuvvet denemelerine karşı hız sınırı (spec §9) Edge Function/API Gateway katmanında.
-- ---------------------------------------------------------------------
create or replace function public.lookup_guest_order(p_order_no text, p_email text)
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object('order_id', o.id, 'access_token', o.guest_access_token)
  from public.orders o
  where o.user_id is null
    and upper(o.order_no) = upper(btrim(p_order_no))
    and lower(o.guest_email::text) = lower(btrim(p_email))
    and o.payment_status <> 'pending';
$$;

revoke execute on function public.can_access_order(public.orders, uuid) from public, anon, authenticated;
revoke execute on function public.notify(uuid, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.advance_demo_order(uuid, uuid) to anon, authenticated;
grant execute on function public.get_order_detail(uuid, uuid) to anon, authenticated;
grant execute on function public.request_return(uuid, jsonb, public.return_reason, uuid, text, text[]) to anon, authenticated;
revoke execute on function public.submit_review(text, integer, text, public.fit_feedback, text, public.size_code, numeric, numeric) from public, anon;
grant execute on function public.submit_review(text, integer, text, public.fit_feedback, text, public.size_code, numeric, numeric) to authenticated;
grant execute on function public.lookup_guest_order(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- İade fotoğrafları için özel depolama (yalnızca Supabase'de; yerel test ortamında storage şeması yok).
-- Yol: {user_id}/{dosya}. Kullanıcı yalnızca kendi klasörüne yazar ve okur.
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public) values ('return-photos', 'return-photos', false)
    on conflict (id) do nothing;
    execute $p$create policy return_photos_insert on storage.objects for insert to authenticated
      with check (bucket_id = 'return-photos' and (storage.foldername(name))[1] = auth.uid()::text)$p$;
    execute $p$create policy return_photos_read on storage.objects for select to authenticated
      using (bucket_id = 'return-photos' and ((storage.foldername(name))[1] = auth.uid()::text
             or public.has_staff_role('admin', 'support', 'warehouse')))$p$;
  end if;
end $$;
