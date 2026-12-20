import { kurus, type Kurus } from './money';

/**
 * Kargo kuralı (spec §18): 1000 TL ve üzeri ücretsiz, altında 49 TL.
 * Varsayılanlardır; çalışma anında değerler `store_settings` tablosundan gelir (spec §11).
 * Bu fonksiyon istemcide yalnızca **gösterim** içindir; nihai hesap sunucuda yapılır (spec §3.2).
 */
export interface ShippingRules {
  freeThreshold: Kurus;
  flatFee: Kurus;
}

export const DEFAULT_SHIPPING_RULES: ShippingRules = {
  freeThreshold: kurus(100_000),
  flatFee: kurus(4_900),
};

export function shippingFee(
  subtotal: number,
  rules: ShippingRules = DEFAULT_SHIPPING_RULES,
): Kurus {
  if (subtotal <= 0) return kurus(0); // boş sepette kargo gösterilmez
  return subtotal >= rules.freeThreshold ? kurus(0) : rules.flatFee;
}

export interface FreeShippingProgress {
  /** 0–1 arası, ilerleme çubuğu için. */
  ratio: number;
  remaining: Kurus;
  unlocked: boolean;
}

export function freeShippingProgress(
  subtotal: number,
  rules: ShippingRules = DEFAULT_SHIPPING_RULES,
): FreeShippingProgress {
  const remaining = Math.max(0, rules.freeThreshold - subtotal);
  return {
    ratio: Math.min(1, Math.max(0, subtotal / rules.freeThreshold)),
    remaining: kurus(remaining),
    unlocked: remaining === 0,
  };
}
