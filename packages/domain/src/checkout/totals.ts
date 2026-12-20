import { kurus, type Kurus } from '../pricing/money';
import { DEFAULT_SHIPPING_RULES, type ShippingRules } from '../pricing/shipping';

/**
 * Sepet toplamları. AYNI kural veritabanında `public.compute_totals()` olarak vardır ve nihai
 * hesap orada yapılır; iki uygulamanın eşitliği supabase/tests/checkout.test.ts içinde test edilir.
 *
 * Kurallar:
 *  - İndirim ara toplamdan düşülür; yüzde indirim kuruşa AŞAĞI yuvarlanır.
 *  - Sabit indirim ara toplamı aşamaz.
 *  - TODO(spec): Ücretsiz kargo eşiği indirim SONRASI tutara uygulanır (Türkiye'deki yaygın uygulama).
 *  - "free_shipping" kuponu kargoyu sıfırlar. İndirim tutarı sıfıra indirse bile kargo alınır.
 */
export type CouponType = 'percent' | 'fixed' | 'free_shipping';

export interface AppliedCoupon {
  type: CouponType;
  /** percent: 1–100, fixed: kuruş, free_shipping: 0 */
  value: number;
}

export interface Totals {
  subtotal: Kurus;
  discount: Kurus;
  shipping: Kurus;
  grandTotal: Kurus;
}

export function computeTotals(
  lines: readonly { unitPriceKurus: number; qty: number }[],
  coupon: AppliedCoupon | null,
  rules: ShippingRules = DEFAULT_SHIPPING_RULES,
): Totals {
  const subtotal = lines.reduce((s, l) => s + l.unitPriceKurus * l.qty, 0);
  let discount = 0;
  if (coupon?.type === 'percent') discount = Math.floor((subtotal * coupon.value) / 100);
  if (coupon?.type === 'fixed') discount = Math.min(subtotal, coupon.value);
  const afterDiscount = subtotal - discount;
  // Kargo yalnızca boş sepette veya kargo kuponunda sıfırdır; indirim tutarı sıfırlasa bile kargo alınır.
  const shipping =
    coupon?.type === 'free_shipping' || subtotal === 0
      ? 0
      : afterDiscount >= rules.freeThreshold
        ? 0
        : rules.flatFee;
  return {
    subtotal: kurus(subtotal),
    discount: kurus(discount),
    shipping: kurus(shipping),
    grandTotal: kurus(afterDiscount + shipping),
  };
}
