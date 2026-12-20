import { toOrderItems, type Address, type CartLine } from '@tuny/domain';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { supabase } from '@/lib/supabase';

/**
 * Sepet ve sipariş API'si (spec §5.7, §5.8). İstemci yalnızca {variant_id, qty} gönderir;
 * fiyat, stok, kupon ve toplam sunucuda (Postgres fonksiyonları) hesaplanır.
 */

const quoteSchema = z.object({
  lines: z.array(
    z.object({
      variant_id: z.string(),
      qty: z.number(),
      unit_price_kurus: z.number().nullable(),
      stock_qty: z.number(),
      available: z.boolean(),
    }),
  ),
  coupon: z
    .object({
      code: z.string(),
      valid: z.boolean(),
      reason: z.string().nullable(),
      type: z.enum(['percent', 'fixed', 'free_shipping']).nullable(),
      value: z.number().nullable(),
    })
    .nullable(),
  totals: z.object({
    subtotal: z.number(),
    discount: z.number(),
    shipping: z.number(),
    grand_total: z.number(),
  }),
  free_shipping_threshold: z.number(),
  shipping_fee: z.number(),
});

export type Quote = z.infer<typeof quoteSchema>;

export async function quoteCart(
  lines: CartLine[],
  coupon: string | null,
  email?: string | null,
): Promise<Quote> {
  const { data, error } = await supabase.rpc('quote_cart', {
    p_items: toOrderItems(lines),
    p_coupon: coupon ?? undefined,
    p_email: email ?? undefined,
  });
  if (error) throw new Error('quote_failed', { cause: error });
  return quoteSchema.parse(data);
}

export function useCartQuote(lines: CartLine[], coupon: string | null, enabled = true) {
  return useQuery({
    // Fiyat almak için yalnızca varyant ve adet anlamlı
    queryKey: ['cart', 'quote', toOrderItems(lines), coupon] as const,
    queryFn: () => quoteCart(lines, coupon),
    enabled: enabled && lines.length > 0,
    staleTime: 30_000,
    networkMode: 'online',
  });
}

// ---------------------------------------------------------------------------
// Sipariş
// ---------------------------------------------------------------------------

export type PlaceOrderErrorCode =
  | 'price_changed'
  | 'insufficient_stock'
  | 'empty_cart'
  | 'guest_email_required'
  | 'invalid_address'
  | 'terms_required'
  | 'installment_not_allowed'
  | 'coupon_invalid'
  | 'unknown';

export class PlaceOrderError extends Error {
  constructor(
    public readonly code: PlaceOrderErrorCode,
    /** price_changed durumunda sunucunun hesapladığı yeni toplam */
    public readonly serverTotal?: number,
  ) {
    super(code);
  }
}

const placeOrderSchema = z.object({
  order_id: z.string(),
  order_no: z.string(),
  access_token: z.string(),
  grand_total: z.number(),
  replayed: z.boolean(),
});

export interface PlaceOrderInput {
  lines: CartLine[];
  address: Address;
  idempotencyKey: string;
  expectedTotal: number;
  acceptTerms: boolean;
  guestEmail: string | null;
  coupon: string | null;
  installments: number;
  isGift: boolean;
  giftNote: string | null;
}

export async function placeOrder(input: PlaceOrderInput) {
  const { data, error } = await supabase.rpc('place_order', {
    p_items: toOrderItems(input.lines),
    p_address: {
      title: input.address.title,
      full_name: input.address.fullName,
      phone: input.address.phone,
      city: input.address.city,
      district: input.address.district,
      address_line: input.address.addressLine,
    },
    p_idempotency_key: input.idempotencyKey,
    p_expected_total: input.expectedTotal,
    p_accept_terms: input.acceptTerms,
    p_guest_email: input.guestEmail ?? undefined,
    p_coupon: input.coupon ?? undefined,
    p_installments: input.installments,
    p_is_gift: input.isGift,
    p_gift_note: input.giftNote ?? undefined,
  });
  if (error) {
    const msg = error.message ?? '';
    const code = (
      [
        'price_changed',
        'insufficient_stock',
        'empty_cart',
        'guest_email_required',
        'invalid_address',
        'terms_required',
        'installment_not_allowed',
      ] as const
    ).find((c) => msg.startsWith(c));
    if (code === 'price_changed') throw new PlaceOrderError(code, Number(error.details));
    if (code) throw new PlaceOrderError(code);
    if (msg.startsWith('coupon_invalid')) throw new PlaceOrderError('coupon_invalid');
    throw new PlaceOrderError('unknown');
  }
  return placeOrderSchema.parse(data);
}

// ---------------------------------------------------------------------------
// Ödeme (demo sağlayıcı) ve sipariş özeti
// ---------------------------------------------------------------------------

export type PaymentFailure =
  | 'insufficient_funds'
  | 'three_ds_failed'
  | 'declined'
  | 'out_of_stock'
  | 'not_test_card'
  | 'unknown';

export type PaymentResult =
  { status: 'paid'; orderNo: string } | { status: 'failed'; reason: PaymentFailure };

const KNOWN_FAILURES: readonly PaymentFailure[] = [
  'insufficient_funds',
  'three_ds_failed',
  'declined',
  'out_of_stock',
  'not_test_card',
];

/**
 * Kart numarası yalnızca demo sağlayıcıya iletilir (iyzico hosted sayfasının yerine) ve hiçbir
 * yerde saklanmaz veya loglanmaz (spec §9). Gerçek entegrasyonda bu adım sağlayıcının
 * sayfasında gerçekleşir ve kart verisi uygulamaya hiç girmez.
 */
export async function simulatePayment(
  orderId: string,
  cardNumber: string,
  accessToken: string | null,
  installments: number,
): Promise<PaymentResult> {
  const { data, error } = await supabase.rpc('simulate_payment', {
    p_order_id: orderId,
    p_card_number: cardNumber,
    p_access_token: accessToken ?? undefined,
    p_installments: installments,
  });
  if (error) {
    const reason = KNOWN_FAILURES.find((r) => (error.message ?? '').startsWith(r)) ?? 'unknown';
    return { status: 'failed', reason };
  }
  const r = z
    .object({
      status: z.enum(['paid', 'failed']),
      reason: z.string().nullable().optional(),
      order_no: z.string(),
    })
    .parse(data);
  if (r.status === 'paid') return { status: 'paid', orderNo: r.order_no };
  const reason = KNOWN_FAILURES.find((f) => f === r.reason) ?? 'unknown';
  return { status: 'failed', reason };
}

export const orderSummarySchema = z.object({
  order_id: z.string(),
  order_no: z.string(),
  status: z.string(),
  payment_status: z.enum(['pending', 'paid', 'failed', 'refunded', 'partially_refunded']),
  failure_code: z.string().nullable(),
  grand_total: z.number(),
  estimated_from: z.string().nullable(),
  estimated_to: z.string().nullable(),
  items: z.array(
    z.object({
      name: z.string(),
      size: z.string(),
      color: z.string(),
      qty: z.number(),
      unit_price: z.number(),
    }),
  ),
});
export type OrderSummary = z.infer<typeof orderSummarySchema>;

export async function getOrderSummary(
  orderId: string,
  accessToken: string | null,
): Promise<OrderSummary | null> {
  const { data, error } = await supabase.rpc('get_order_summary', {
    p_order_id: orderId,
    p_access_token: accessToken ?? undefined,
  });
  if (error) throw new Error('order_summary_failed', { cause: error });
  return data ? orderSummarySchema.parse(data) : null;
}

// ---------------------------------------------------------------------------
// Kayıtlı adresler (giriş yapmış kullanıcı; RLS ile yalnızca sahibi)
// ---------------------------------------------------------------------------

export interface SavedAddress extends Address {
  id: string;
  isDefault: boolean;
}

export async function fetchAddresses(): Promise<SavedAddress[]> {
  const { data, error } = await supabase
    .from('addresses')
    .select('id,title,full_name,phone,city,district,address_line,is_default')
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw new Error('addresses_failed', { cause: error });
  return data.map((a) => ({
    id: a.id,
    title: a.title,
    fullName: a.full_name,
    phone: a.phone,
    city: a.city as Address['city'],
    district: a.district,
    addressLine: a.address_line,
    isDefault: a.is_default,
  }));
}

export async function saveAddress(userId: string, a: Address, makeDefault: boolean): Promise<void> {
  if (makeDefault) {
    // Tek varsayılan adres kısıtı (addresses_one_default) için önce diğerleri kaldırılır.
    await supabase
      .from('addresses')
      .update({ is_default: false })
      .eq('user_id', userId)
      .eq('is_default', true);
  }
  const { error } = await supabase.from('addresses').insert({
    user_id: userId,
    title: a.title,
    full_name: a.fullName,
    phone: a.phone,
    city: a.city,
    district: a.district,
    address_line: a.addressLine,
    is_default: makeDefault,
  });
  if (error) throw new Error('address_save_failed', { cause: error });
}

export function useAddresses(enabled: boolean) {
  return useQuery({ queryKey: ['addresses'], queryFn: fetchAddresses, enabled });
}
