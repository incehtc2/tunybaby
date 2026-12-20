-- =====================================================================
-- Faz 3 · Sepet, ödeme ve sipariş (spec §3.2, §5.7, §5.8, §17)
--
-- İlke: fiyat, stok ve sipariş kararları YALNIZCA burada verilir. İstemci yalnızca
-- {variant_id, qty} gönderir; fiyatı asla göndermez.
--
--   quote_cart        → güncel fiyat/stok/kupon/toplam (sepet ekranı, fiyat değişikliği uyarısı)
--   place_order       → sipariş oluşturur (ödeme bekliyor). İdempotent. Beklenen toplam tutmazsa reddeder.
--   simulate_payment  → DEMO ödeme sağlayıcısı (iyzico hosted sayfasının yerine; yalnızca test kartları)
--   finalize_paid_order (iç) → stok düşümü atomik; yetmezse tüm düşümler geri alınır
--   get_order_summary → onay ekranı ve "uygulama ödeme sırasında kapandı" durum sorgusu
-- =====================================================================

alter table public.orders
  add column guest_access_token uuid not null default gen_random_uuid(),
  add column delivery_method text not null default 'standard' check (delivery_method in ('standard')),
  add column estimated_delivery_from date,
  add column estimated_delivery_to date,
  add column payment_failure_code text,
  add column paid_at timestamptz;

alter table public.store_settings
  add column payment_mode text not null default 'simulated'
  check (payment_mode in ('simulated', 'iyzico_sandbox'));

-- Demo test kartları. İstemciye kapalı (RLS açık, politika yok).
create table public.payment_test_cards (
  number text primary key,
  outcome text not null check (outcome in ('success','insufficient_funds','three_ds_failed','declined'))
);
alter table public.payment_test_cards enable row level security;
revoke all on public.payment_test_cards from anon, authenticated;
-- packages/domain/src/checkout/payment.ts → TEST_CARDS ile aynı (testli)
insert into public.payment_test_cards values
  ('5528790000000008', 'success'),
  ('4766620000000001', 'success'),
  ('4111111111111129', 'insufficient_funds'),
  ('5406670000000009', 'three_ds_failed'),
  ('4129111111111111', 'declined');

-- Ödeme denemeleri: denetim için. Kart numarası SAKLANMAZ, yalnızca son 4 hane (spec §9).
create table public.payment_attempts (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  outcome text not null,
  card_last4 char(4),
  installments smallint not null default 1,
  created_at timestamptz not null default now()
);
alter table public.payment_attempts enable row level security;
create policy payment_attempts_read on public.payment_attempts for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));
revoke insert, update, delete on public.payment_attempts from anon, authenticated;

-- ---------------------------------------------------------------------
-- Toplam hesabı. packages/domain/src/checkout/totals.ts → computeTotals ile aynı (testli).
-- ---------------------------------------------------------------------
create or replace function public.compute_totals(
  p_subtotal integer,
  p_coupon_type public.coupon_type,
  p_coupon_value integer
)
returns table (subtotal integer, discount integer, shipping integer, grand_total integer)
language plpgsql stable
set search_path = ''
as $$
declare
  s public.store_settings;
  d integer := 0;
  sh integer := 0;
begin
  select * into s from public.store_settings limit 1;
  if p_coupon_type = 'percent' then d := floor(p_subtotal * p_coupon_value / 100.0);
  elsif p_coupon_type = 'fixed' then d := least(p_subtotal, p_coupon_value);
  end if;
  if p_subtotal > 0 and p_coupon_type is distinct from 'free_shipping' then
    sh := case when (p_subtotal - d) >= s.free_shipping_threshold_kurus then 0 else s.shipping_fee_kurus end;
  end if;
  return query select p_subtotal, d, sh, p_subtotal - d + sh;
end $$;

-- Sepet kalemlerini sunucu fiyatıyla eşler. Geçersiz kalem → available = false.
create or replace function public.price_items(p_items jsonb)
returns table (
  variant_id uuid, qty integer, unit_price_kurus integer, stock_qty integer, available boolean,
  product_name text, image_url text, sku text, size public.size_code, color text
)
language sql stable
set search_path = ''
as $$
  with req as (
    select (e ->> 'variant_id')::uuid as variant_id, greatest(1, least(20, (e ->> 'qty')::int)) as qty
    from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) e
  )
  select
    r.variant_id,
    r.qty,
    coalesce(v.price_override_kurus, p.price_kurus),
    coalesce(v.stock_qty, 0),
    coalesce(v.is_active and p.is_active, false),
    p.name, (select pi.url from public.product_images pi where pi.product_id = p.id order by pi.sort_order limit 1),
    v.sku, v.size, pc.name
  from req r
  left join public.product_variants v on v.id = r.variant_id
  left join public.products p on p.id = v.product_id
  left join public.product_colors pc on pc.id = v.color_id;
$$;

-- Kupon kontrolü. Sebep kodları istemcide çevrilir (spec §5.7 "geçersizse neden açıklanır").
create or replace function public.check_coupon(
  p_code text, p_subtotal integer, p_user uuid, p_email text
)
returns table (coupon_type public.coupon_type, coupon_value integer, reason text)
language plpgsql stable
set search_path = ''
as $$
declare
  c public.coupons;
  used int;
begin
  if p_code is null or btrim(p_code) = '' then return; end if;
  -- Büyük/küçük harf duyarsız (boş search_path'te citext operatörü çözülmediği için açık lower()).
  select * into c from public.coupons where lower(code::text) = lower(btrim(p_code));
  if not found then return query select null::public.coupon_type, 0, 'not_found'; return; end if;
  if not c.is_active then return query select null::public.coupon_type, 0, 'inactive'; return; end if;
  if c.starts_at is not null and c.starts_at > now() then
    return query select null::public.coupon_type, 0, 'not_started'; return; end if;
  if c.ends_at is not null and c.ends_at <= now() then
    return query select null::public.coupon_type, 0, 'expired'; return; end if;
  if p_subtotal < c.min_order_kurus then
    return query select null::public.coupon_type, c.min_order_kurus, 'min_order'; return; end if;
  if c.usage_limit is not null and c.used_count >= c.usage_limit then
    return query select null::public.coupon_type, 0, 'usage_limit'; return; end if;
  if c.per_user_limit is not null and (p_user is not null or p_email is not null) then
    select count(*) into used from public.orders o
    where lower(o.coupon_code::text) = lower(c.code::text) and o.payment_status = 'paid'
      and ((p_user is not null and o.user_id = p_user) or (p_email is not null and lower(o.guest_email::text) = lower(p_email)));
    if used >= c.per_user_limit then
      return query select null::public.coupon_type, 0, 'per_user_limit'; return; end if;
  end if;
  return query select c.type, c.value, null::text;
end $$;

-- ---------------------------------------------------------------------
-- quote_cart: sepet ekranı için güncel durum
-- ---------------------------------------------------------------------
create or replace function public.quote_cart(p_items jsonb, p_coupon text default null, p_email text default null)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  lines jsonb;
  sub integer;
  cp record;
  t record;
  s public.store_settings;
begin
  select * into s from public.store_settings limit 1;
  select
    coalesce(jsonb_agg(jsonb_build_object(
      'variant_id', i.variant_id, 'qty', i.qty, 'unit_price_kurus', i.unit_price_kurus,
      'stock_qty', case when i.available then i.stock_qty else 0 end, 'available', i.available
    )), '[]'),
    coalesce(sum(i.unit_price_kurus * i.qty) filter (where i.available), 0)
  into lines, sub
  from public.price_items(p_items) i;

  select * into cp from public.check_coupon(p_coupon, sub, auth.uid(), p_email);
  select * into t from public.compute_totals(sub, cp.coupon_type, cp.coupon_value);

  return jsonb_build_object(
    'lines', lines,
    'coupon', case when p_coupon is null or btrim(p_coupon) = '' then null else jsonb_build_object(
      'code', upper(btrim(p_coupon)), 'valid', cp.reason is null and cp.coupon_type is not null,
      'reason', cp.reason, 'type', cp.coupon_type, 'value', cp.coupon_value) end,
    'totals', jsonb_build_object('subtotal', t.subtotal, 'discount', t.discount, 'shipping', t.shipping, 'grand_total', t.grand_total),
    'free_shipping_threshold', s.free_shipping_threshold_kurus,
    'shipping_fee', s.shipping_fee_kurus
  );
end $$;

-- İş günü ekleme (hafta sonu atlanır). domain/delivery.ts ile aynı kural.
create or replace function public.add_business_days(p_from date, p_days int)
returns date language plpgsql immutable set search_path = '' as $$
declare d date := p_from; n int := 0;
begin
  while n < p_days loop
    d := d + 1;
    if extract(isodow from d) < 6 then n := n + 1; end if;
  end loop;
  return d;
end $$;

-- ---------------------------------------------------------------------
-- place_order (spec §5.8). Sipariş "ödeme bekliyor" olarak oluşur; stok henüz düşmez (spec §3.2).
-- ---------------------------------------------------------------------
create or replace function public.place_order(
  p_items jsonb,
  p_address jsonb,
  p_idempotency_key uuid,
  p_expected_total integer,
  p_accept_terms boolean,
  p_guest_email text default null,
  p_coupon text default null,
  p_installments integer default 1,
  p_is_gift boolean default false,
  p_gift_note text default null
)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  existing public.orders;
  o public.orders;
  sub integer;
  bad int;
  cp record;
  t record;
  email extensions.citext := nullif(btrim(coalesce(p_guest_email, '')), '')::extensions.citext;
begin
  -- İdempotency (spec §5.8: çift tıklama). Aynı anahtar → aynı sipariş.
  select * into existing from public.orders where idempotency_key = p_idempotency_key;
  if found then
    if existing.user_id is distinct from uid then raise exception 'idempotency_conflict' using errcode = 'P0001'; end if;
    return jsonb_build_object('order_id', existing.id, 'order_no', existing.order_no,
      'access_token', existing.guest_access_token, 'grand_total', existing.grand_total_kurus, 'replayed', true);
  end if;

  if not coalesce(p_accept_terms, false) then raise exception 'terms_required' using errcode = 'P0001'; end if;
  if uid is null and (email is null or email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then
    raise exception 'guest_email_required' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'empty_cart' using errcode = 'P0001';
  end if;
  if coalesce(p_address ->> 'full_name', '') = '' or coalesce(p_address ->> 'phone', '') !~ '^\+905\d{9}$'
     or coalesce(p_address ->> 'city', '') = '' or coalesce(p_address ->> 'district', '') = ''
     or length(coalesce(p_address ->> 'address_line', '')) < 10 then
    raise exception 'invalid_address' using errcode = 'P0001';
  end if;
  if char_length(coalesce(p_gift_note, '')) > 300 then raise exception 'gift_note_too_long' using errcode = 'P0001'; end if;

  -- Fiyat ve stok sunucudan
  select count(*) filter (where not available or stock_qty < qty), coalesce(sum(unit_price_kurus * qty), 0)
  into bad, sub
  from public.price_items(p_items);
  if bad > 0 then raise exception 'insufficient_stock' using errcode = 'P0001'; end if;

  select * into cp from public.check_coupon(p_coupon, sub, uid, email::text);
  if p_coupon is not null and btrim(p_coupon) <> '' and cp.reason is not null then
    raise exception 'coupon_invalid:%', cp.reason using errcode = 'P0001';
  end if;
  select * into t from public.compute_totals(sub, cp.coupon_type, cp.coupon_value);

  -- Spec §17: sepetteki fiyat ile ödeme anındaki fiyat farklıysa kullanıcı onaylamalı.
  if t.grand_total <> p_expected_total then
    raise exception 'price_changed' using errcode = 'P0001', detail = t.grand_total::text;
  end if;

  -- Taksit kuralı: domain/payment.ts → installmentOptions ile aynı
  if p_installments not in (1, 3, 6, 9)
     or (p_installments = 3 and t.grand_total < 50000)
     or (p_installments = 6 and t.grand_total < 100000)
     or (p_installments = 9 and t.grand_total < 200000) then
    raise exception 'installment_not_allowed' using errcode = 'P0001';
  end if;

  insert into public.orders (
    user_id, guest_email, subtotal_kurus, discount_kurus, shipping_kurus, grand_total_kurus,
    coupon_code, payment_method, installments, idempotency_key, shipping_address_snapshot,
    is_gift, gift_note, estimated_delivery_from, estimated_delivery_to
  ) values (
    uid, case when uid is null then email end, t.subtotal, t.discount, t.shipping, t.grand_total,
    case when cp.coupon_type is not null then upper(btrim(p_coupon))::extensions.citext end,
    'card', p_installments, p_idempotency_key,
    jsonb_build_object(
      'title', p_address ->> 'title', 'full_name', p_address ->> 'full_name', 'phone', p_address ->> 'phone',
      'city', p_address ->> 'city', 'district', p_address ->> 'district', 'address_line', p_address ->> 'address_line'
    ),
    coalesce(p_is_gift, false), nullif(btrim(coalesce(p_gift_note, '')), ''),
    public.add_business_days(current_date, 2), public.add_business_days(current_date, 4)
  ) returning * into o;

  -- Anlık görüntü (snapshot): ürün sonradan değişse de sipariş değişmez (spec §3.3)
  insert into public.order_items (order_id, variant_id, product_name_snapshot, image_url_snapshot, sku, size, color, unit_price_kurus, quantity)
  select o.id, i.variant_id, i.product_name, i.image_url, i.sku, i.size, i.color, i.unit_price_kurus, i.qty
  from public.price_items(p_items) i;

  return jsonb_build_object('order_id', o.id, 'order_no', o.order_no, 'access_token', o.guest_access_token,
    'grand_total', o.grand_total_kurus, 'replayed', false);
end $$;

-- ---------------------------------------------------------------------
-- Ödeme onayı (iç). Stok düşümü atomik: alt işlem içinde; herhangi bir satır yetmezse
-- tüm düşümler geri alınır ve ödeme "stok tükendi" ile başarısız sayılır (spec §17).
-- Gerçek sağlayıcıda bu fonksiyonu webhook (service_role) çağırır.
-- ---------------------------------------------------------------------
create or replace function public.finalize_paid_order(p_order_id uuid, p_provider_ref text)
returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  o public.orders;
  it record;
  ok boolean := true;
begin
  select * into o from public.orders where id = p_order_id for update;
  if o.payment_status = 'paid' then return 'paid'; end if;

  begin
    for it in select variant_id, quantity from public.order_items where order_id = o.id loop
      update public.product_variants set stock_qty = stock_qty - it.quantity
      where id = it.variant_id and stock_qty >= it.quantity;
      if not found then raise exception 'out_of_stock'; end if;
    end loop;
  exception when others then
    ok := false; -- alt işlem geri alındı: hiçbir varyantın stoğu düşmedi
  end;

  if not ok then
    update public.orders set payment_status = 'failed', payment_failure_code = 'out_of_stock' where id = o.id;
    return 'out_of_stock';
  end if;

  update public.orders
  set payment_status = 'paid', status = 'preparing', payment_provider_ref = p_provider_ref,
      payment_failure_code = null, paid_at = now()
  where id = o.id;

  update public.products p set sold_count = p.sold_count + s.q
  from (select v.product_id, sum(oi.quantity) q from public.order_items oi
        join public.product_variants v on v.id = oi.variant_id where oi.order_id = o.id group by v.product_id) s
  where p.id = s.product_id;

  if o.coupon_code is not null then
    update public.coupons set used_count = used_count + 1 where lower(code::text) = lower(o.coupon_code::text);
  end if;

  insert into public.shipments (order_id, carrier, status, events)
  values (o.id, 'Yurtiçi Kargo (Demo)', 'preparing',
          jsonb_build_array(jsonb_build_object('status', 'preparing', 'at', now())));

  if o.user_id is not null then
    -- Sipariş onayı bildirimi (spec §10, zorunlu)
    insert into public.notifications (user_id, type, title, body, payload)
    values (o.user_id, 'order_confirmed', 'Siparişin alındı', 'Sipariş no ' || o.order_no,
            jsonb_build_object('order_id', o.id));
    delete from public.carts where user_id = o.user_id;
  end if;
  return 'paid';
end $$;

-- ---------------------------------------------------------------------
-- DEMO ödeme sağlayıcısı (spec §1.2). iyzico hosted ödeme sayfasının yerini tutar.
-- Yalnızca payment_test_cards listesindeki numaraları kabul eder; diğerleri reddedilir.
-- ---------------------------------------------------------------------
create or replace function public.simulate_payment(
  p_order_id uuid, p_card_number text, p_access_token uuid default null, p_installments integer default 1
)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  o public.orders;
  card public.payment_test_cards;
  digits text := regexp_replace(coalesce(p_card_number, ''), '\D', '', 'g');
  result text;
begin
  if (select payment_mode from public.store_settings limit 1) <> 'simulated' then
    raise exception 'simulator_disabled' using errcode = 'P0001';
  end if;

  select * into o from public.orders where id = p_order_id;
  if not found or not (
    (o.user_id is not null and o.user_id = auth.uid())
    or (o.user_id is null and o.guest_access_token = p_access_token)
  ) then
    raise exception 'order_not_found' using errcode = 'P0001';
  end if;
  if o.payment_status = 'paid' then
    return jsonb_build_object('status', 'paid', 'order_no', o.order_no);
  end if;
  if o.status = 'cancelled' then raise exception 'order_cancelled' using errcode = 'P0001'; end if;

  select * into card from public.payment_test_cards where number = digits;
  if not found then
    -- Gerçek kart numarası işlenmez ve saklanmaz.
    raise exception 'not_test_card' using errcode = 'P0001';
  end if;

  insert into public.payment_attempts (order_id, outcome, card_last4, installments)
  values (o.id, card.outcome, right(digits, 4), greatest(1, p_installments));

  if card.outcome = 'success' then
    result := public.finalize_paid_order(o.id, 'SIM-' || substr(md5(o.id::text || clock_timestamp()::text), 1, 12));
  else
    update public.orders set payment_status = 'failed', payment_failure_code = card.outcome where id = o.id;
    result := card.outcome;
  end if;

  return jsonb_build_object(
    'status', case when result = 'paid' then 'paid' else 'failed' end,
    'reason', case when result = 'paid' then null else result end,
    'order_no', o.order_no
  );
end $$;

-- Onay ekranı ve "uygulama ödeme sırasında kapandıysa durum sorgusu" (spec §5.8)
create or replace function public.get_order_summary(p_order_id uuid, p_access_token uuid default null)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  o public.orders;
begin
  select * into o from public.orders where id = p_order_id;
  if not found or not (
    (o.user_id is not null and o.user_id = auth.uid())
    or (o.user_id is null and o.guest_access_token = p_access_token)
  ) then
    return null;
  end if;
  return jsonb_build_object(
    'order_id', o.id, 'order_no', o.order_no, 'status', o.status, 'payment_status', o.payment_status,
    'failure_code', o.payment_failure_code, 'grand_total', o.grand_total_kurus,
    'estimated_from', o.estimated_delivery_from, 'estimated_to', o.estimated_delivery_to,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('name', product_name_snapshot, 'size', size,
              'color', color, 'qty', quantity, 'unit_price', unit_price_kurus)), '[]')
              from public.order_items where order_id = o.id)
  );
end $$;

-- Yetkiler: iç fonksiyonlar API'ye kapalı.
revoke execute on function public.finalize_paid_order(uuid, text) from public, anon, authenticated;
revoke execute on function public.price_items(jsonb) from public, anon, authenticated;
revoke execute on function public.check_coupon(text, integer, uuid, text) from public, anon, authenticated;
grant execute on function public.quote_cart(jsonb, text, text) to anon, authenticated;
grant execute on function public.place_order(jsonb, jsonb, uuid, integer, boolean, text, text, integer, boolean, text) to anon, authenticated;
grant execute on function public.simulate_payment(uuid, text, uuid, integer) to anon, authenticated;
grant execute on function public.get_order_summary(uuid, uuid) to anon, authenticated;
grant execute on function public.compute_totals(integer, public.coupon_type, integer) to anon, authenticated;
