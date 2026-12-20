import type { CatalogFilters, CatalogQuery, SortKey } from '@tuny/domain';
import { supabase } from '@/lib/supabase';
import {
  CARD_COLUMNS,
  parseCards,
  suggestionsSchema,
  type Category,
  type ProductCard,
  type Suggestion,
} from './types';

/**
 * Katalog okuma API'si (spec §5.2–§5.6). Ekranlar Supabase'i doğrudan çağırmaz.
 * Tüm okuma RLS'e tabidir: pasif ürün, kategori ve banner hiçbir zaman gelmez.
 */

export const PAGE_SIZE = 20;

class ApiError extends Error {
  constructor(cause: unknown) {
    // Ham veritabanı mesajı kullanıcıya gösterilmez; ekran genel hata durumunu gösterir.
    super('catalog_request_failed', { cause });
  }
}

function unwrap<T>(res: { data: T | null; error: unknown }): T {
  if (res.error) throw new ApiError(res.error);
  return res.data as T;
}

const SORT_COLUMNS: Record<SortKey, { column: string; ascending: boolean }[]> = {
  newest: [{ column: 'created_at', ascending: false }],
  price_asc: [{ column: 'price_kurus', ascending: true }],
  price_desc: [{ column: 'price_kurus', ascending: false }],
  best_selling: [{ column: 'sold_count', ascending: false }],
  top_rated: [
    { column: 'rating_avg', ascending: false },
    { column: 'rating_count', ascending: false },
  ],
  discount: [{ column: 'discount_percent', ascending: false }],
};

const viewQuery = (select: string, opts: { count?: 'exact'; head?: boolean }) =>
  supabase.from('product_cards').select(select, opts);
type CardsBuilder = ReturnType<typeof viewQuery>;

/**
 * Kart sorgusu: arama varsa search_products RPC'si (aynı satır tipini döndürür), yoksa görünüm.
 * İkisi de product_cards satırı olduğundan aynı filtre zinciri uygulanabilir.
 */
function cardsQuery(
  query: CatalogQuery,
  select: string,
  opts: { count?: 'exact'; head?: boolean },
): CardsBuilder {
  if (!query.q) return viewQuery(select, opts);
  return supabase
    .rpc('search_products', { q: query.q }, opts)
    .select(select) as unknown as CardsBuilder;
}

/**
 * Filtreleri sorguya uygular. Hem liste hem "Uygula (48 ürün)" sayımı bu fonksiyonu kullanır;
 * böylece sayı ile liste asla ayrışmaz.
 */
function applyFilters(
  b: CardsBuilder,
  f: CatalogFilters,
  categoryId: string | null,
  collectionIds: string[] | null,
): CardsBuilder {
  let q = b;
  if (categoryId) q = q.contains('category_ids', [categoryId]);
  // Koleksiyon boşsa hiçbir ürün eşleşmemeli.
  if (collectionIds) q = q.in('id', collectionIds.length ? collectionIds : [NO_MATCH_ID]);
  if (f.sizes.length) q = q.overlaps(f.inStock ? 'sizes_in_stock' : 'sizes', f.sizes);
  if (f.colors.length) q = q.overlaps('color_families', f.colors);
  if (f.safety.length) q = q.contains('safety_tags', f.safety);
  if (f.closures.length) q = q.in('closure_type', f.closures);
  if (f.genders.length) q = q.in('gender', f.genders);
  if (f.priceMin !== null) q = q.gte('price_kurus', f.priceMin);
  if (f.priceMax !== null) q = q.lte('price_kurus', f.priceMax);
  if (f.onSale) q = q.gt('discount_percent', 0);
  if (f.inStock) q = q.gt('total_stock', 0);
  return q;
}

const NO_MATCH_ID = '00000000-0000-0000-0000-000000000000';

export async function resolveCategoryId(slug: string | null): Promise<string | null> {
  if (!slug) return null;
  const res = await supabase.from('categories').select('id').eq('slug', slug).maybeSingle();
  return unwrap(res)?.id ?? null;
}

export async function resolveCollectionProductIds(slug: string | null): Promise<string[] | null> {
  if (!slug) return null;
  const res = await supabase
    .from('collections')
    .select('collection_products(product_id, sort_order)')
    .eq('slug', slug)
    .maybeSingle();
  const row = unwrap(res);
  return (row?.collection_products ?? []).map((cp) => cp.product_id);
}

export interface CardPage {
  items: ProductCard[];
  total: number;
  page: number;
}

async function scope(query: CatalogQuery) {
  return Promise.all([
    resolveCategoryId(query.categorySlug),
    resolveCollectionProductIds(query.collectionSlug),
  ]);
}

export async function fetchProductCards(query: CatalogQuery, page: number): Promise<CardPage> {
  const [categoryId, collectionIds] = await scope(query);
  let q = applyFilters(
    cardsQuery(query, CARD_COLUMNS, { count: 'exact' }),
    query.filters,
    categoryId,
    collectionIds,
  );
  // Aramada sıralama seçilmemişse ilgi sırası (RPC sırası) korunur.
  if (!(query.q && query.sort === 'newest')) {
    for (const s of SORT_COLUMNS[query.sort])
      q = q.order(s.column, { ascending: s.ascending, nullsFirst: false });
    q = q.order('id'); // sayfa sınırlarında kararlı sıra
  }
  const from = page * PAGE_SIZE;
  const res = await q.range(from, from + PAGE_SIZE - 1);
  if (res.error) throw new ApiError(res.error);
  return { items: parseCards(res.data ?? []), total: res.count ?? 0, page };
}

/** Filtre sayfasındaki canlı sonuç sayısı (spec §5.3: "Uygula (48 ürün)"). */
export async function countProducts(query: CatalogQuery): Promise<number> {
  const [categoryId, collectionIds] = await scope(query);
  const res = await applyFilters(
    cardsQuery(query, 'id', { count: 'exact', head: true }),
    query.filters,
    categoryId,
    collectionIds,
  );
  if (res.error) throw new ApiError(res.error);
  return res.count ?? 0;
}

export async function fetchCardsByIds(ids: readonly string[]): Promise<ProductCard[]> {
  if (!ids.length) return [];
  const res = await supabase.from('product_cards').select(CARD_COLUMNS).in('id', ids);
  const cards = parseCards(unwrap(res) ?? []);
  // Çağıranın sırası korunur (ör. son gezilenler).
  const order = new Map(ids.map((id, i) => [id, i]));
  return cards.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}

export async function fetchCardsSorted(
  sort: SortKey,
  limit: number,
  excludeIds: string[] = [],
): Promise<ProductCard[]> {
  let q = supabase.from('product_cards').select(CARD_COLUMNS);
  if (excludeIds.length) q = q.not('id', 'in', `(${excludeIds.join(',')})`);
  for (const s of SORT_COLUMNS[sort])
    q = q.order(s.column, { ascending: s.ascending, nullsFirst: false });
  return parseCards(unwrap(await q.limit(limit)) ?? []);
}

export async function fetchCategories(): Promise<Category[]> {
  const res = await supabase
    .from('categories')
    .select('id,parent_id,slug,name_tr,icon,sort_order')
    .order('sort_order');
  return (unwrap(res) ?? []).map((c) => ({
    id: c.id,
    parentId: c.parent_id,
    slug: c.slug,
    name: c.name_tr,
    icon: c.icon,
    sortOrder: c.sort_order,
  }));
}

export async function fetchSuggestions(q: string): Promise<Suggestion[]> {
  const res = await supabase.rpc('search_suggestions', { q });
  const parsed = suggestionsSchema.safeParse(unwrap(res));
  return parsed.success ? parsed.data : [];
}

export async function fetchPopularSearches(): Promise<string[]> {
  const res = await supabase.from('store_settings').select('popular_searches').maybeSingle();
  return unwrap(res)?.popular_searches ?? [];
}

// ---------------------------------------------------------------------------
// Ana sayfa
// ---------------------------------------------------------------------------

export interface Banner {
  id: string;
  imageUrl: string;
  alt: string;
  title: string | null;
  linkType: 'product' | 'category' | 'collection' | 'url' | 'none';
  linkTarget: string | null;
}

export interface Collection {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  coverUrl: string | null;
  coverAlt: string | null;
  productIds: string[];
}

export async function fetchBanners(): Promise<Banner[]> {
  const res = await supabase
    .from('banners')
    .select('id,image_url,image_url_mobile,alt_text,title,link_type,link_target')
    .eq('placement', 'home_hero')
    .order('sort_order');
  return (unwrap(res) ?? []).map((b) => ({
    id: b.id,
    imageUrl: b.image_url_mobile ?? b.image_url,
    alt: b.alt_text,
    title: b.title,
    linkType: b.link_type,
    linkTarget: b.link_target,
  }));
}

export async function fetchCollections(): Promise<Collection[]> {
  const res = await supabase
    .from('collections')
    .select('id,slug,title,subtitle,cover_url,cover_alt,collection_products(product_id,sort_order)')
    .order('sort_order');
  return (unwrap(res) ?? []).map((c) => ({
    id: c.id,
    slug: c.slug,
    title: c.title,
    subtitle: c.subtitle,
    coverUrl: c.cover_url,
    coverAlt: c.cover_alt,
    productIds: [...c.collection_products]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((cp) => cp.product_id),
  }));
}

/**
 * "Kombini tamamla" (spec §5.5): aynı cinsiyete (veya unisex) uygun, FARKLI türde ve stokta olan
 * ürünler; en çok satanlar önce. TODO(spec): elle seçilmiş kombin ilişkisi panelde (Faz 5) tanımlanabilir.
 */
export async function fetchCompleteTheLook(
  productId: string,
  artKind: string,
  gender: 'girl' | 'boy' | 'unisex',
): Promise<ProductCard[]> {
  const res = await supabase
    .from('product_cards')
    .select(CARD_COLUMNS)
    .neq('id', productId)
    .neq('art_kind', artKind)
    .in('gender', gender === 'unisex' ? ['girl', 'boy', 'unisex'] : [gender, 'unisex'])
    .gt('total_stock', 0)
    .order('sold_count', { ascending: false })
    .limit(8);
  return parseCards(unwrap(res) ?? []);
}
