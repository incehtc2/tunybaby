import { SIZE_CHART, type SizeCode, type SizeDefinition } from './size-chart';

/**
 * Beden önerisi (spec §1.1): yönlendiricidir, kesin değildir. Arayüz `confidence` alanını
 * kullanıcıya açıkça yansıtmalıdır.
 */
export type RecommendationBasis = 'exact' | 'between' | 'outOfRange' | 'weightOnly' | 'ageOnly';

export interface SizeRecommendation {
  size: SizeCode;
  basis: RecommendationBasis;
  confidence: 'high' | 'medium' | 'low';
}

export interface RecommendInput {
  heightCm?: number | null;
  weightKg?: number | null;
  ageMonths?: number | null;
}

const first = SIZE_CHART[0]!;
const last = SIZE_CHART[SIZE_CHART.length - 1]!;

/** Değeri içeren bedenler arasından en büyüğünü döndürür (sınır üst bedene gider). */
function largestContaining(
  value: number,
  pick: (s: SizeDefinition) => { min: number; max: number },
) {
  let found: SizeDefinition | undefined;
  for (const s of SIZE_CHART) {
    const r = pick(s);
    if (value >= r.min && value <= r.max) found = s;
  }
  return found;
}

function byHeight(h: number): SizeRecommendation {
  const exact = largestContaining(h, (s) => s.heightCm);
  if (exact) {
    // Aralığın üst sınırındaysa bir sonraki beden de değerlendirilmeli; yine de içeren beden seçilir.
    return { size: exact.code, basis: 'exact', confidence: 'high' };
  }
  if (h < first.heightCm.min) return { size: first.code, basis: 'outOfRange', confidence: 'low' };
  if (h > last.heightCm.max) return { size: last.code, basis: 'outOfRange', confidence: 'low' };
  // Tablo boşluğu: büyüyen çocuk ilkesiyle bir üst beden.
  const upper = SIZE_CHART.find((s) => s.heightCm.min > h) ?? last;
  return { size: upper.code, basis: 'between', confidence: 'medium' };
}

function byRange(
  value: number,
  pick: (s: SizeDefinition) => { min: number; max: number },
  basis: RecommendationBasis,
): SizeRecommendation {
  const hit = largestContaining(value, pick);
  if (hit) return { size: hit.code, basis, confidence: 'medium' };
  if (value < pick(first).min) return { size: first.code, basis: 'outOfRange', confidence: 'low' };
  if (value > pick(last).max) return { size: last.code, basis: 'outOfRange', confidence: 'low' };
  const upper = SIZE_CHART.find((s) => pick(s).min > value) ?? last;
  return { size: upper.code, basis, confidence: 'low' };
}

function valid(n: number | null | undefined): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0;
}

export function recommendSize(input: RecommendInput): SizeRecommendation | null {
  if (valid(input.heightCm)) return byHeight(input.heightCm);
  if (valid(input.weightKg)) return byRange(input.weightKg, (s) => s.weightKg, 'weightOnly');
  if (typeof input.ageMonths === 'number' && input.ageMonths >= 0) {
    return byRange(input.ageMonths, (s) => s.ageMonths, 'ageOnly');
  }
  return null;
}

/**
 * Çocuk profilinde yalnızca doğum ayı/yılı tutulur (spec §1.1 veri minimizasyonu).
 * Ay farkı ayın 1'ine göre hesaplanır.
 */
export function ageInMonths(birthYear: number, birthMonth: number, now: Date = new Date()): number {
  const months = (now.getFullYear() - birthYear) * 12 + (now.getMonth() + 1 - birthMonth);
  return Math.max(0, months);
}
