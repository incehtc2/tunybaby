-- =====================================================================
-- Sipariş detayında ürün fotoğrafı: kalemler, sipariş anındaki görselin anlık kopyasını
-- (order_items.image_url_snapshot) `image_url` olarak döndürür. Uygulamada ürün çizimleri kaldırıldı
-- (karar 2026-12-21). Fonksiyonun geri kalanı 20261221000300_post_order.sql ile aynıdır.
-- =====================================================================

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
        'image_url', oi.image_url_snapshot,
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
