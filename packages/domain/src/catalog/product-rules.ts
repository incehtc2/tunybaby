import { discountPercent } from '../pricing/money';
import { SIZE_CODES, type SizeCode } from '../size/size-chart';

/**
 * Ürün kartı ve PDP için görüntüleme kuralları (spec §5.3, §5.5).
 * Bu kurallar gösterim içindir; stok ve fiyatın nihai doğrulaması sunucudadır (spec §3.2).
 */

/** "Son N adet" rozeti bu eşik ve altında gösterilir (spec §5.3: stok 3 veya daha az). */
export const LOW_STOCK_THRESHOLD = 3;
/** "Yeni" rozeti için gün sayısı. TODO(spec): spec süre belirtmiyor; 30 gün varsayıldı. */
export const NEW_PRODUCT_DAYS = 30;

export type StockState = { kind: 'ok' } | { kind: 'low'; count: number } | { kind: 'out' };

export function stockState(qty: number): StockState {
  if (qty <= 0) return { kind: 'out' };
  if (qty <= LOW_STOCK_THRESHOLD) return { kind: 'low', count: qty };
  return { kind: 'ok' };
}

export type ProductBadge =
  | { kind: 'new' }
  | { kind: 'sale'; percent: number }
  | { kind: 'lowStock'; count: number }
  | { kind: 'soldOut' };

export interface BadgeInput {
  priceKurus: number;
  compareAtKurus: number | null;
  totalStock: number;
  createdAt: string | Date;
}

/**
 * Kart rozetleri, öncelik sırasıyla. Tükenen üründe yalnızca "Tükendi" gösterilir
 * (kart gri olur, spec §5.3). En fazla 2 rozet: kart kalabalıklaşmasın.
 */
export function productBadges(p: BadgeInput, now: Date = new Date()): ProductBadge[] {
  if (p.totalStock <= 0) return [{ kind: 'soldOut' }];
  const badges: ProductBadge[] = [];
  const percent = discountPercent(p.priceKurus, p.compareAtKurus);
  if (percent !== null) badges.push({ kind: 'sale', percent });
  if (p.totalStock <= LOW_STOCK_THRESHOLD) badges.push({ kind: 'lowStock', count: p.totalStock });
  const ageDays = (now.getTime() - new Date(p.createdAt).getTime()) / 86_400_000;
  if (ageDays <= NEW_PRODUCT_DAYS) badges.push({ kind: 'new' });
  return badges.slice(0, 2);
}

/** Renk noktaları: en fazla 4, sonrası "+N" (spec §5.3). */
export function colorDots<T>(colors: readonly T[], max = 4): { visible: T[]; extra: number } {
  return { visible: colors.slice(0, max), extra: Math.max(0, colors.length - max) };
}

// ---------------------------------------------------------------------------
// PDP varyant seçimi
// ---------------------------------------------------------------------------

export interface VariantLite {
  id: string;
  colorId: string;
  size: SizeCode;
  stockQty: number;
  isActive: boolean;
  priceOverrideKurus: number | null;
}

export interface SizeOption {
  size: SizeCode;
  variantId: string | null;
  stock: StockState;
}

/**
 * Seçili renk için TÜM bedenler (spec §5.5: tümü görünür, stoksuz olan üstü çizili ama dokunulabilir).
 * Renkte hiç üretilmeyen beden listelenmez.
 */
export function sizeOptionsForColor(
  variants: readonly VariantLite[],
  colorId: string,
): SizeOption[] {
  const byColor = variants.filter((v) => v.colorId === colorId && v.isActive);
  return SIZE_CODES.flatMap((size) => {
    const v = byColor.find((x) => x.size === size);
    return v ? [{ size, variantId: v.id, stock: stockState(v.stockQty) }] : [];
  });
}

/** Varsayılan renk: stoğu olan ilk renk; hiçbiri yoksa ilk renk. */
export function defaultColorId(
  colors: readonly { id: string }[],
  variants: readonly VariantLite[],
): string | null {
  const inStock = colors.find((c) =>
    variants.some((v) => v.colorId === c.id && v.isActive && v.stockQty > 0),
  );
  return inStock?.id ?? colors[0]?.id ?? null;
}

// ---------------------------------------------------------------------------
// Kalıp özeti (spec §5.5): "Müşterilerin %70'i normal bedenini seçiyor" — yeterli yorum varsa
// ---------------------------------------------------------------------------

/** TODO(spec): "yeterli yorum" sayısı belirtilmemiş; 5 varsayıldı. */
export const MIN_FIT_REVIEWS = 5;

export interface FitCounts {
  small: number;
  true_to_size: number;
  large: number;
}

export type FitSummary =
  | { kind: 'insufficient' }
  | { kind: 'dominant'; fit: keyof FitCounts; percent: number; total: number };

export function fitSummary(c: FitCounts): FitSummary {
  const total = c.small + c.true_to_size + c.large;
  if (total < MIN_FIT_REVIEWS) return { kind: 'insufficient' };
  const entries = Object.entries(c) as [keyof FitCounts, number][];
  const [fit, n] = entries.reduce((a, b) => (b[1] > a[1] ? b : a));
  return { kind: 'dominant', fit, percent: Math.round((n / total) * 100), total };
}

// ---------------------------------------------------------------------------
// Cihazda tutulan kısa listeler (son gezilenler, son aramalar)
// ---------------------------------------------------------------------------

/** Başa ekler, tekrarı kaldırır, uzunluğu sınırlar. */
export function pushRecent<T>(
  list: readonly T[],
  item: T,
  max: number,
  eq: (a: T, b: T) => boolean = Object.is,
): T[] {
  return [item, ...list.filter((x) => !eq(x, item))].slice(0, max);
}

/**
 * Misafir favorileri girişte hesapla birleştirilir (spec §5.6). Çakışmada tek liste:
 * sunucuda olmayan yerel kayıtlar eklenecek liste olarak döner.
 */
export function favoritesToUpload(local: readonly string[], server: readonly string[]): string[] {
  const s = new Set(server);
  return [...new Set(local)].filter((id) => !s.has(id));
}
