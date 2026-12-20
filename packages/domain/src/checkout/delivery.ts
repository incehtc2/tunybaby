/**
 * Tahmini teslim tarihi aralığı (spec §5.8 "standart kargo, tahmini tarih aralığı").
 * TODO(spec): Kargo firması entegrasyonu yok (§1.2); standart kargo 2–4 iş günü varsayıldı.
 * Hafta sonu sayılmaz; resmi tatiller hesaba katılmaz.
 */
export const STANDARD_DELIVERY_BUSINESS_DAYS = { min: 2, max: 4 } as const;

export function addBusinessDays(from: Date, days: number): Date {
  const d = new Date(from);
  let added = 0;
  while (added < days) {
    d.setDate(d.getDate() + 1);
    const wd = d.getDay();
    if (wd !== 0 && wd !== 6) added++;
  }
  return d;
}

export function estimatedDelivery(from: Date = new Date()): { from: Date; to: Date } {
  return {
    from: addBusinessDays(from, STANDARD_DELIVERY_BUSINESS_DAYS.min),
    to: addBusinessDays(from, STANDARD_DELIVERY_BUSINESS_DAYS.max),
  };
}
