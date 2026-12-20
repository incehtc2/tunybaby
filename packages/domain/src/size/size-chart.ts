/**
 * Beden tablosu: tek doğru kaynak (spec §1.1, docs/faz-0/02-beden-standardi.md).
 * Aralıklar [min, max] kapalıdır; sınır değerler öneride üst bedene atanır.
 *
 * TODO(spec): 3–6 ay (62 cm'de biter) ile 6–9 ay (68 cm'de başlar) arasında 62–68 cm boşluğu var.
 * Marka kalıp tablosu ile doğrulanmalı.
 */

export const SIZE_CODES = ['0-3m', '3-6m', '6-9m', '9-12m', '12-18m', '18-24m', '2-3y'] as const;
export type SizeCode = (typeof SIZE_CODES)[number];

export interface Range {
  min: number;
  max: number;
}

export interface SizeDefinition {
  code: SizeCode;
  /** i18n anahtarı; etiket metni çeviri dosyasındadır. */
  labelKey: `size.${SizeCode}`;
  heightCm: Range;
  weightKg: Range;
  ageMonths: Range;
}

export const SIZE_CHART: readonly SizeDefinition[] = [
  {
    code: '0-3m',
    labelKey: 'size.0-3m',
    heightCm: { min: 50, max: 56 },
    weightKg: { min: 3, max: 5 },
    ageMonths: { min: 0, max: 3 },
  },
  {
    code: '3-6m',
    labelKey: 'size.3-6m',
    heightCm: { min: 56, max: 62 },
    weightKg: { min: 5, max: 7 },
    ageMonths: { min: 3, max: 6 },
  },
  {
    code: '6-9m',
    labelKey: 'size.6-9m',
    heightCm: { min: 68, max: 74 },
    weightKg: { min: 7, max: 9 },
    ageMonths: { min: 6, max: 9 },
  },
  {
    code: '9-12m',
    labelKey: 'size.9-12m',
    heightCm: { min: 74, max: 80 },
    weightKg: { min: 9, max: 10.5 },
    ageMonths: { min: 9, max: 12 },
  },
  {
    code: '12-18m',
    labelKey: 'size.12-18m',
    heightCm: { min: 80, max: 86 },
    weightKg: { min: 10, max: 12 },
    ageMonths: { min: 12, max: 18 },
  },
  {
    code: '18-24m',
    labelKey: 'size.18-24m',
    heightCm: { min: 86, max: 92 },
    weightKg: { min: 12, max: 13.5 },
    ageMonths: { min: 18, max: 24 },
  },
  {
    code: '2-3y',
    labelKey: 'size.2-3y',
    heightCm: { min: 92, max: 98 },
    weightKg: { min: 13, max: 15 },
    ageMonths: { min: 24, max: 36 },
  },
] as const;

export function getSize(code: SizeCode): SizeDefinition {
  const s = SIZE_CHART.find((d) => d.code === code);
  if (!s) throw new Error(`Bilinmeyen beden: ${code}`);
  return s;
}

export function isSizeCode(v: string): v is SizeCode {
  return (SIZE_CODES as readonly string[]).includes(v);
}

/** Bir sonraki beden (büyüyen çocuk önerisi, spec §1.1). Son bedense null. */
export function nextSize(code: SizeCode): SizeCode | null {
  const i = SIZE_CODES.indexOf(code);
  return SIZE_CODES[i + 1] ?? null;
}
