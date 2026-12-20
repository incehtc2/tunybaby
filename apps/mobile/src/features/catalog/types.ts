import { SIZE_CODES, type Views } from '@tuny/domain';
import { z } from 'zod';

/**
 * product_cards görünümünden gelen satırın temiz hâli. Postgres görünüm sütunlarını
 * "boş olabilir" olarak bildirdiği için satırlar burada doğrulanır ve varsayılanlar atanır.
 */
const colorSchema = z.object({ id: z.string(), name: z.string(), hex: z.string() });

export const ART_KINDS = [
  'body',
  'tulum',
  'sweatshirt',
  'pantolon',
  'elbise',
  'mont',
  'pijama',
  't-shirt',
  'sapka',
  'corap',
  'bandana',
  'battaniye',
  'set',
] as const;
export type ArtKind = (typeof ART_KINDS)[number];

export const productCardSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  brand: z
    .string()
    .nullable()
    .transform((v) => v ?? 'Tuny Baby'),
  category_slug: z.string().nullable(),
  art_kind: z
    .string()
    .nullable()
    .transform((v): ArtKind =>
      (ART_KINDS as readonly string[]).includes(v ?? '') ? (v as ArtKind) : 'body',
    ),
  price_kurus: z.number(),
  compare_at_kurus: z.number().nullable(),
  discount_percent: z
    .number()
    .nullable()
    .transform((v) => v ?? 0),
  created_at: z.string(),
  image_url: z.string().nullable(),
  image_alt: z.string().nullable(),
  blurhash: z.string().nullable(),
  colors: z
    .array(colorSchema)
    .nullable()
    .transform((v) => v ?? []),
  color_count: z
    .number()
    .nullable()
    .transform((v) => v ?? 0),
  sizes: z
    .array(z.enum(SIZE_CODES))
    .nullable()
    .transform((v) => v ?? []),
  sizes_in_stock: z
    .array(z.enum(SIZE_CODES))
    .nullable()
    .transform((v) => v ?? []),
  total_stock: z
    .number()
    .nullable()
    .transform((v) => v ?? 0),
  rating_avg: z.coerce
    .number()
    .nullable()
    .transform((v) => v ?? 0),
  rating_count: z
    .number()
    .nullable()
    .transform((v) => v ?? 0),
  is_demo: z
    .boolean()
    .nullable()
    .transform((v) => v ?? true),
});

export type ProductCard = z.output<typeof productCardSchema>;
export type ProductCardRow = Views<'product_cards'>;

/** Geçersiz satır listeyi bozmaz; atlanır (görünüm şeması değişirse uygulama çökmez). */
export function parseCards(rows: readonly unknown[]): ProductCard[] {
  return rows.flatMap((r) => {
    const p = productCardSchema.safeParse(r);
    return p.success ? [p.data] : [];
  });
}

export const CARD_COLUMNS =
  'id,slug,name,brand,category_slug,art_kind,price_kurus,compare_at_kurus,discount_percent,created_at,image_url,image_alt,blurhash,colors,color_count,sizes,sizes_in_stock,total_stock,rating_avg,rating_count,is_demo';

export interface Category {
  id: string;
  parentId: string | null;
  slug: string;
  name: string;
  icon: string | null;
  sortOrder: number;
}

export interface CategoryNode extends Category {
  children: CategoryNode[];
}

export function buildCategoryTree(list: readonly Category[]): CategoryNode[] {
  const nodes = new Map<string, CategoryNode>(list.map((c) => [c.id, { ...c, children: [] }]));
  const roots: CategoryNode[] = [];
  for (const n of nodes.values()) {
    const parent = n.parentId ? nodes.get(n.parentId) : undefined;
    if (parent) parent.children.push(n);
    else roots.push(n);
  }
  const sort = (arr: CategoryNode[]) => {
    arr.sort((a, b) => a.sortOrder - b.sortOrder);
    arr.forEach((n) => sort(n.children));
  };
  sort(roots);
  return roots;
}

export type Suggestion = { kind: 'category' | 'product'; label: string; slug: string };
export const suggestionsSchema = z.array(
  z.object({ kind: z.enum(['category', 'product']), label: z.string(), slug: z.string() }),
);
