import { z } from 'zod';
import { SIZE_CODES, type SizeCode } from '../size/size-chart';
import {
  CLOSURE_TYPES,
  GENDERS,
  SAFETY_TAGS,
  type ClosureType,
  type Gender,
  type SafetyTag,
} from './enums';

/**
 * Ürün listesi (PLP) ve arama sonuçları için filtre/sıralama modeli (spec §5.3).
 * Filtreler URL parametresine çevrilebilir: derin bağlantı ve geri dönüşte durum korunur.
 */

export const COLOR_FAMILIES = [
  'white',
  'cream',
  'beige',
  'pink',
  'blue',
  'navy',
  'green',
  'yellow',
  'gray',
  'red',
  'brown',
  'multi',
] as const;
export type ColorFamily = (typeof COLOR_FAMILIES)[number];

/** Filtre çiplerindeki renk örnekleri. Veri katmanına aittir (bileşenlerde ham hex yasak). */
export const COLOR_FAMILY_SWATCH: Record<ColorFamily, string> = {
  white: '#FFFFFF',
  cream: '#EFE6D8',
  beige: '#D9C7AE',
  pink: '#F2C9CF',
  blue: '#BFD9E8',
  navy: '#2E3F5C',
  green: '#C5D9C0',
  yellow: '#F3E2A9',
  gray: '#C9C6C1',
  red: '#C9534A',
  brown: '#8A6A50',
  multi: '#CFE3EE',
};

export const SORT_KEYS = [
  'newest',
  'price_asc',
  'price_desc',
  'best_selling',
  'top_rated',
  'discount',
] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export interface CatalogFilters {
  sizes: SizeCode[];
  colors: ColorFamily[];
  safety: SafetyTag[];
  closures: ClosureType[];
  genders: Gender[];
  /** Kuruş. */
  priceMin: number | null;
  priceMax: number | null;
  onSale: boolean;
  inStock: boolean;
}

export interface CatalogQuery {
  categorySlug: string | null;
  q: string | null;
  collectionSlug: string | null;
  filters: CatalogFilters;
  sort: SortKey;
}

export const EMPTY_FILTERS: CatalogFilters = {
  sizes: [],
  colors: [],
  safety: [],
  closures: [],
  genders: [],
  priceMin: null,
  priceMax: null,
  onSale: false,
  inStock: false,
};

export const DEFAULT_SORT: SortKey = 'newest';

export function countActiveFilters(f: CatalogFilters): number {
  return (
    f.sizes.length +
    f.colors.length +
    f.safety.length +
    f.closures.length +
    f.genders.length +
    (f.priceMin !== null || f.priceMax !== null ? 1 : 0) +
    (f.onSale ? 1 : 0) +
    (f.inStock ? 1 : 0)
  );
}

type ListKey = 'sizes' | 'colors' | 'safety' | 'closures' | 'genders';

export function toggleInList<K extends ListKey>(
  f: CatalogFilters,
  key: K,
  value: CatalogFilters[K][number],
): CatalogFilters {
  const list = f[key] as readonly string[];
  const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
  return { ...f, [key]: next };
}

/** Seçili filtrelerin çip listesi (üstte yatay, tek dokunuşla kaldırılabilir; spec §5.3). */
export type FilterChip =
  | { kind: 'size'; value: SizeCode }
  | { kind: 'color'; value: ColorFamily }
  | { kind: 'safety'; value: SafetyTag }
  | { kind: 'closure'; value: ClosureType }
  | { kind: 'gender'; value: Gender }
  | { kind: 'price'; min: number | null; max: number | null }
  | { kind: 'onSale' }
  | { kind: 'inStock' };

export function activeChips(f: CatalogFilters): FilterChip[] {
  const chips: FilterChip[] = [
    ...f.sizes.map((value) => ({ kind: 'size' as const, value })),
    ...f.colors.map((value) => ({ kind: 'color' as const, value })),
    ...f.safety.map((value) => ({ kind: 'safety' as const, value })),
    ...f.closures.map((value) => ({ kind: 'closure' as const, value })),
    ...f.genders.map((value) => ({ kind: 'gender' as const, value })),
  ];
  if (f.priceMin !== null || f.priceMax !== null) {
    chips.push({ kind: 'price', min: f.priceMin, max: f.priceMax });
  }
  if (f.onSale) chips.push({ kind: 'onSale' });
  if (f.inStock) chips.push({ kind: 'inStock' });
  return chips;
}

export function removeChip(f: CatalogFilters, chip: FilterChip): CatalogFilters {
  switch (chip.kind) {
    case 'size':
      return { ...f, sizes: f.sizes.filter((v) => v !== chip.value) };
    case 'color':
      return { ...f, colors: f.colors.filter((v) => v !== chip.value) };
    case 'safety':
      return { ...f, safety: f.safety.filter((v) => v !== chip.value) };
    case 'closure':
      return { ...f, closures: f.closures.filter((v) => v !== chip.value) };
    case 'gender':
      return { ...f, genders: f.genders.filter((v) => v !== chip.value) };
    case 'price':
      return { ...f, priceMin: null, priceMax: null };
    case 'onSale':
      return { ...f, onSale: false };
    case 'inStock':
      return { ...f, inStock: false };
  }
}

// ---------------------------------------------------------------------------
// URL parametreleri ↔ filtreler. Geçersiz değerler sessizce atılır (derin bağlantı güvenliği, spec §9).
// ---------------------------------------------------------------------------

export type SearchParams = Record<string, string | string[] | undefined>;

const csv = <T extends readonly string[]>(allowed: T) =>
  z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => {
      const raw = Array.isArray(v) ? v.join(',') : (v ?? '');
      const set = new Set(raw.split(',').map((s) => s.trim()));
      return allowed.filter((a) => set.has(a)) as T[number][];
    });

const kurusParam = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((v) => {
    const n = Number(Array.isArray(v) ? v[0] : v);
    return Number.isInteger(n) && n >= 0 ? n : null;
  });

const flag = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((v) => (Array.isArray(v) ? v[0] : v) === '1');

const text = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((v) => {
    const s = (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 80) ?? '';
    return s === '' ? null : s;
  });

const slug = text.transform((s) => (s && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) ? s : null));

const paramsSchema = z.object({
  category: slug,
  collection: slug,
  q: text,
  sizes: csv(SIZE_CODES),
  colors: csv(COLOR_FAMILIES),
  safety: csv(SAFETY_TAGS),
  closures: csv(CLOSURE_TYPES),
  genders: csv(GENDERS),
  min: kurusParam,
  max: kurusParam,
  sale: flag,
  stock: flag,
  sort: z
    .string()
    .optional()
    .transform((v) =>
      (SORT_KEYS as readonly string[]).includes(v ?? '') ? (v as SortKey) : DEFAULT_SORT,
    ),
});

export function parseCatalogParams(params: SearchParams): CatalogQuery {
  const p = paramsSchema.parse(params);
  let { min, max } = p;
  if (min !== null && max !== null && min > max) [min, max] = [max, min];
  return {
    categorySlug: p.category,
    collectionSlug: p.collection,
    q: p.q,
    sort: p.sort,
    filters: {
      sizes: p.sizes,
      colors: p.colors,
      safety: p.safety,
      closures: p.closures,
      genders: p.genders,
      priceMin: min,
      priceMax: max,
      onSale: p.sale,
      inStock: p.stock,
    },
  };
}

/** Yalnızca dolu alanları yazar; böylece URL kısa ve okunur kalır. */
export function serializeCatalogParams(q: CatalogQuery): Record<string, string> {
  const out: Record<string, string> = {};
  const f = q.filters;
  if (q.categorySlug) out.category = q.categorySlug;
  if (q.collectionSlug) out.collection = q.collectionSlug;
  if (q.q) out.q = q.q;
  if (f.sizes.length) out.sizes = f.sizes.join(',');
  if (f.colors.length) out.colors = f.colors.join(',');
  if (f.safety.length) out.safety = f.safety.join(',');
  if (f.closures.length) out.closures = f.closures.join(',');
  if (f.genders.length) out.genders = f.genders.join(',');
  if (f.priceMin !== null) out.min = String(f.priceMin);
  if (f.priceMax !== null) out.max = String(f.priceMax);
  if (f.onSale) out.sale = '1';
  if (f.inStock) out.stock = '1';
  if (q.sort !== DEFAULT_SORT) out.sort = q.sort;
  return out;
}
