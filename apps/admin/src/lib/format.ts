import { formatMoney } from '@tuny/domain';

export { formatMoney };

const dateTime = new Intl.DateTimeFormat('tr-TR', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Europe/Istanbul',
});
const dateOnly = new Intl.DateTimeFormat('tr-TR', {
  dateStyle: 'medium',
  timeZone: 'Europe/Istanbul',
});
const shortDay = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const number = new Intl.NumberFormat('tr-TR');
const percent = new Intl.NumberFormat('tr-TR', { style: 'percent', maximumFractionDigits: 1 });

export const formatDateTime = (v: string | null | undefined) =>
  v ? dateTime.format(new Date(v)) : '—';
export const formatDate = (v: string | null | undefined) =>
  v ? dateOnly.format(new Date(v)) : '—';
/** "2026-12-20" gibi takvim günü (saat dilimi kaydırması olmadan). */
export const formatDay = (v: string) => shortDay.format(new Date(`${v}T00:00:00Z`));
export const formatNumber = (n: number) => number.format(n);
export const formatPercent = (n: number) => percent.format(n);

/** Kuruş → form alanı değeri ("349,90"). */
export const kurusToInput = (k: number | null | undefined) =>
  k === null || k === undefined ? '' : (k / 100).toFixed(2).replace('.', ',');

/** ISO tarih → datetime-local alanı (İstanbul saati). */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
  return parts.replace(' ', 'T');
}

/** datetime-local değeri İstanbul saati olarak yorumlanır (TR sabit UTC+3). */
export function fromLocalInput(v: string): string {
  return v ? `${v}:00+03:00` : '';
}
