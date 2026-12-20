/**
 * Para tutarları her yerde **kuruş cinsinden tam sayı** olarak taşınır (kayan nokta hatası olmaz).
 * Veritabanında `integer` (price_kurus) olarak saklanır. Gösterim yalnızca formatMoney ile yapılır.
 */
export type Kurus = number & { readonly __brand: 'Kurus' };

export function kurus(n: number): Kurus {
  if (!Number.isInteger(n) || n < 0) throw new Error(`Geçersiz kuruş tutarı: ${n}`);
  return n as Kurus;
}

/** "349.90" veya 349.9 değerini kuruşa çevirir (CSV ve form girişi için). */
export function parseTry(input: string | number): Kurus {
  const s = typeof input === 'number' ? input.toFixed(2) : input.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) throw new Error(`Geçersiz fiyat: ${input}`);
  const [lira, frac = ''] = s.split('.');
  return kurus(Number(lira) * 100 + Number(frac.padEnd(2, '0')));
}

const formatter = new Intl.NumberFormat('tr-TR', {
  style: 'currency',
  currency: 'TRY',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatMoney(amount: Kurus | number): string {
  return formatter.format(amount / 100);
}

/** İndirim oranı (tam sayı yüzde, aşağı yuvarlanır). Geçerli indirim yoksa null. */
export function discountPercent(
  price: number,
  compareAt: number | null | undefined,
): number | null {
  if (!compareAt || compareAt <= price) return null;
  return Math.floor(((compareAt - price) / compareAt) * 100);
}
