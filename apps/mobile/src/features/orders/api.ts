import type { ReturnReason, SizeCode } from '@tuny/domain';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { decode } from 'base64-arraybuffer';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { z } from 'zod';
import { supabase } from '@/lib/supabase';

/**
 * Sipariş sonrası API (spec §5.9, §5.10, §10). Sahiplik sunucuda doğrulanır: giriş yapmış
 * kullanıcı veya misafir erişim anahtarı.
 */

// ---------------------------------------------------------------------------
// Sipariş listesi (giriş yapmış kullanıcı, RLS)
// ---------------------------------------------------------------------------

export interface OrderListItem {
  id: string;
  orderNo: string;
  status: string;
  createdAt: string;
  grandTotal: number;
  items: { name: string; qty: number }[];
}

export async function fetchMyOrders(): Promise<OrderListItem[]> {
  const { data, error } = await supabase
    .from('orders')
    .select(
      'id,order_no,status,created_at,grand_total_kurus,payment_status,order_items(product_name_snapshot,quantity)',
    )
    // Ödenmemiş siparişler listede gösterilmez; yarım kalan ödeme sepet ekranında hatırlatılır.
    .neq('payment_status', 'pending')
    .order('created_at', { ascending: false });
  if (error) throw new Error('orders_failed', { cause: error });
  return data.map((o) => ({
    id: o.id,
    orderNo: o.order_no,
    status: o.status,
    createdAt: o.created_at,
    grandTotal: o.grand_total_kurus,
    items: o.order_items.map((i) => ({ name: i.product_name_snapshot, qty: i.quantity })),
  }));
}

export function useMyOrders(enabled: boolean) {
  return useQuery({ queryKey: ['orders', 'mine'], queryFn: fetchMyOrders, enabled });
}

// ---------------------------------------------------------------------------
// Sipariş detayı
// ---------------------------------------------------------------------------

const eventSchema = z.object({ status: z.string(), at: z.string() });

export const orderDetailSchema = z.object({
  order_id: z.string(),
  order_no: z.string(),
  status: z.enum([
    'awaiting_payment',
    'preparing',
    'shipped',
    'delivered',
    'return_in_progress',
    'returned',
    'cancelled',
  ]),
  payment_status: z.string(),
  created_at: z.string(),
  paid_at: z.string().nullable(),
  subtotal: z.number(),
  discount: z.number(),
  shipping: z.number(),
  grand_total: z.number(),
  coupon_code: z.string().nullable(),
  installments: z.number(),
  card_last4: z.string().nullable(),
  address: z.object({
    title: z.string().nullable(),
    full_name: z.string(),
    phone: z.string(),
    city: z.string(),
    district: z.string(),
    address_line: z.string(),
  }),
  is_gift: z.boolean(),
  gift_note: z.string().nullable(),
  guest_email: z.string().nullable(),
  estimated_from: z.string().nullable(),
  estimated_to: z.string().nullable(),
  items: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      size: z.string(),
      color: z.string(),
      sku: z.string(),
      qty: z.number(),
      unit_price: z.number(),
      product_slug: z.string().nullable(),
      art_kind: z.string().nullable(),
      color_hex: z.string().nullable(),
      /** Sipariş anındaki ürün fotoğrafı (eski sunucu yanıtlarında yok). */
      image_url: z.string().nullable().optional(),
      returned_qty: z.number(),
      reviewed: z.boolean(),
    }),
  ),
  shipment: z
    .object({
      carrier: z.string(),
      tracking_no: z.string().nullable(),
      status: z.string(),
      events: z.array(eventSchema),
      delivered_at: z.string().nullable(),
    })
    .nullable(),
  returns: z.array(
    z.object({
      id: z.string(),
      status: z.enum(['requested', 'approved', 'rejected', 'in_transit', 'received', 'refunded']),
      reason: z.string(),
      return_code: z.string().nullable(),
      return_tracking_no: z.string().nullable(),
      refund: z.number().nullable(),
      events: z.array(eventSchema),
      requested_at: z.string(),
      items: z.array(z.object({ order_item_id: z.string(), qty: z.number() })),
    }),
  ),
  return_window_days: z.number(),
});
export type OrderDetail = z.infer<typeof orderDetailSchema>;

export async function fetchOrderDetail(
  orderId: string,
  token: string | null,
): Promise<OrderDetail | null> {
  // Demo: kargo/iade adımlarını zamana göre ilerlet (spec §1.2), sonra oku.
  await supabase.rpc('advance_demo_order', {
    p_order_id: orderId,
    p_access_token: token ?? undefined,
  });
  const { data, error } = await supabase.rpc('get_order_detail', {
    p_order_id: orderId,
    p_access_token: token ?? undefined,
  });
  if (error) throw new Error('order_detail_failed', { cause: error });
  return data ? orderDetailSchema.parse(data) : null;
}

const TERMINAL = new Set(['delivered', 'returned', 'cancelled']);

/** Ekran odaktayken ve sipariş sonuçlanmamışken 30 sn'de bir yenilenir (canlı takip hissi). */
export function useOrderDetail(orderId: string, token: string | null) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['orders', 'detail', orderId],
    queryFn: () => fetchOrderDetail(orderId, token),
    refetchInterval: (query) => {
      const d = query.state.data;
      const openReturn = d?.returns.some((r) => r.status !== 'refunded' && r.status !== 'rejected');
      return d && TERMINAL.has(d.status) && !openReturn ? false : 30_000;
    },
  });
  useFocusEffect(
    useCallback(() => {
      void qc.invalidateQueries({ queryKey: ['orders', 'detail', orderId] });
    }, [qc, orderId]),
  );
  return q;
}

// ---------------------------------------------------------------------------
// İade
// ---------------------------------------------------------------------------

export type ReturnErrorCode =
  | 'not_delivered'
  | 'window_expired'
  | 'return_open'
  | 'photo_required'
  | 'invalid_items'
  | 'unknown';

export class ReturnError extends Error {
  constructor(public readonly code: ReturnErrorCode) {
    super(code);
  }
}

export async function requestReturn(input: {
  orderId: string;
  token: string | null;
  items: { orderItemId: string; qty: number }[];
  reason: ReturnReason;
  note: string | null;
  photoUrls: string[];
}): Promise<{ returnId: string; returnCode: string; refund: number }> {
  const { data, error } = await supabase.rpc('request_return', {
    p_order_id: input.orderId,
    p_items: input.items.map((i) => ({ order_item_id: i.orderItemId, qty: i.qty })),
    p_reason: input.reason,
    p_access_token: input.token ?? undefined,
    p_note: input.note ?? undefined,
    p_photo_urls: input.photoUrls,
  });
  if (error) {
    const codes: ReturnErrorCode[] = [
      'not_delivered',
      'window_expired',
      'return_open',
      'photo_required',
      'invalid_items',
    ];
    throw new ReturnError(codes.find((c) => (error.message ?? '').startsWith(c)) ?? 'unknown');
  }
  const r = z
    .object({ return_id: z.string(), return_code: z.string(), refund: z.number() })
    .parse(data);
  return { returnId: r.return_id, returnCode: r.return_code, refund: r.refund };
}

/**
 * Hasar fotoğrafı yükleme: özel `return-photos` deposuna, kullanıcının kendi klasörüne
 * ({user_id}/...). Yalnızca giriş yapmış kullanıcı yükleyebilir (depolama politikası).
 */
export async function uploadReturnPhoto(
  userId: string,
  base64: string,
  mime: string,
): Promise<string> {
  const ext = mime === 'image/png' ? 'png' : 'jpg';
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage
    .from('return-photos')
    .upload(path, decode(base64), { contentType: mime, upsert: false });
  if (error) throw new Error('upload_failed', { cause: error });
  return path;
}

// ---------------------------------------------------------------------------
// Değerlendirme
// ---------------------------------------------------------------------------

export async function submitReview(input: {
  productSlug: string;
  rating: number;
  title: string | null;
  body: string;
  fit: 'small' | 'true_to_size' | 'large';
  size: SizeCode | null;
  childHeightCm: number | null;
  childWeightKg: number | null;
}): Promise<void> {
  const { error } = await supabase.rpc('submit_review', {
    p_product_slug: input.productSlug,
    p_rating: input.rating,
    p_body: input.body,
    p_fit: input.fit,
    p_title: input.title ?? undefined,
    p_size: input.size ?? undefined,
    p_child_height_cm: input.childHeightCm ?? undefined,
    p_child_weight_kg: input.childWeightKg ?? undefined,
  });
  if (error)
    throw new Error(
      (error.message ?? '').startsWith('already_reviewed') ? 'already_reviewed' : 'unknown',
    );
}

// ---------------------------------------------------------------------------
// Misafir sipariş sorgusu
// ---------------------------------------------------------------------------

export async function lookupGuestOrder(
  orderNo: string,
  email: string,
): Promise<{ orderId: string; token: string } | null> {
  const { data, error } = await supabase.rpc('lookup_guest_order', {
    p_order_no: orderNo,
    p_email: email,
  });
  if (error) throw new Error('lookup_failed', { cause: error });
  if (!data) return null;
  const r = z.object({ order_id: z.string(), access_token: z.string() }).parse(data);
  return { orderId: r.order_id, token: r.access_token };
}
