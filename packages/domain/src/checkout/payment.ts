/**
 * Ödeme: taksit seçenekleri, kart doğrulama ve DEMO test kartları (spec §1.2, §5.8).
 *
 * Kart bilgisi uygulamada saklanmaz ve loglanmaz (spec §9). Demo sağlayıcı yalnızca aşağıdaki test
 * kartlarını kabul eder; gerçek bir kart numarası girilirse işlem reddedilir.
 */

export type PaymentOutcome = 'success' | 'insufficient_funds' | 'three_ds_failed' | 'declined';

export interface TestCard {
  number: string;
  outcome: PaymentOutcome;
}

/** Luhn algoritmasına uygun, yalnızca demo için tanımlı numaralar. Veritabanındaki listeyle aynı. */
export const TEST_CARDS: readonly TestCard[] = [
  { number: '5528790000000008', outcome: 'success' },
  { number: '4766620000000001', outcome: 'success' },
  { number: '4111111111111129', outcome: 'insufficient_funds' },
  { number: '5406670000000009', outcome: 'three_ds_failed' },
  { number: '4129111111111111', outcome: 'declined' },
] as const;

export function digitsOnly(v: string): string {
  return v.replace(/\D/g, '');
}

export function luhnValid(cardNumber: string): boolean {
  const d = digitsOnly(cardNumber);
  if (d.length < 12 || d.length > 19) return false;
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return sum % 10 === 0;
}

/** "5528790000000008" → "5528 7900 0000 0008" (yazarken biçimlendirme). */
export function formatCardNumber(v: string): string {
  return digitsOnly(v)
    .slice(0, 19)
    .replace(/(\d{4})(?=\d)/g, '$1 ');
}

/** "1229" → "12/29" */
export function formatExpiry(v: string): string {
  const d = digitsOnly(v).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

export function expiryValid(mmYY: string, now: Date = new Date()): boolean {
  const m = /^(\d{2})\/(\d{2})$/.exec(mmYY);
  if (!m) return false;
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return false;
  // Kart, son kullanma ayının sonuna kadar geçerlidir.
  return new Date(year, month, 1) > now;
}

// ---------------------------------------------------------------------------
// Taksit (ilk sürüm: kredi kartı + taksit, spec §18)
// TODO(spec): Banka/kart programına göre taksit ve vade farkı sağlayıcıdan gelir. Demo kuralı:
// 3 taksit ≥ 500 TL, 6 taksit ≥ 1000 TL, 9 taksit ≥ 2000 TL; hepsi vade farksız.
// ---------------------------------------------------------------------------
const INSTALLMENT_RULES: readonly { count: number; minKurus: number }[] = [
  { count: 1, minKurus: 0 },
  { count: 3, minKurus: 50_000 },
  { count: 6, minKurus: 100_000 },
  { count: 9, minKurus: 200_000 },
];

export interface InstallmentOption {
  count: number;
  /** Aylık tutar (kuruş). Son taksit kuruş farkını üstlenir; burada yukarı yuvarlanmış aylık gösterilir. */
  monthlyKurus: number;
  totalKurus: number;
}

export function installmentOptions(totalKurus: number): InstallmentOption[] {
  return INSTALLMENT_RULES.filter((r) => totalKurus >= r.minKurus).map((r) => ({
    count: r.count,
    monthlyKurus: Math.ceil(totalKurus / r.count),
    totalKurus,
  }));
}

export function isAllowedInstallment(totalKurus: number, count: number): boolean {
  return installmentOptions(totalKurus).some((o) => o.count === count);
}
