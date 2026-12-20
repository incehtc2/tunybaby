import { SIZE_CODES, type SizeCode, type VariantLite } from '@tuny/domain';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { ART_KINDS, type ArtKind } from './types';

/**
 * Ürün detayı (PDP, spec §5.5) API'si: ürün + renkler + varyantlar + görseller + belgeler,
 * yorum istatistiği ve yorum listesi.
 */

export interface ProductColor {
  id: string;
  name: string;
  hex: string;
  pattern: string | null;
}

export interface ProductVariant extends VariantLite {
  sku: string;
  chestCm: number | null;
  lengthCm: number | null;
  sleeveCm: number | null;
}

export interface ProductImage {
  id: string;
  colorId: string | null;
  url: string;
  alt: string;
  blurhash: string | null;
}

export interface ProductDetail {
  id: string;
  slug: string;
  name: string;
  brand: string;
  description: string;
  longDescription: string | null;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  gender: 'girl' | 'boy' | 'unisex';
  artKind: ArtKind;
  fabric: string;
  closure: string;
  hasCords: boolean;
  careCodes: string[];
  safetyTags: string[];
  fitType: string | null;
  usageWarning: string | null;
  originCountry: string | null;
  modelInfo: string | null;
  priceKurus: number;
  compareAtKurus: number | null;
  isDemo: boolean;
  colors: ProductColor[];
  variants: ProductVariant[];
  images: ProductImage[];
  certificates: {
    id: string;
    kind: string;
    title: string;
    fileUrl: string | null;
    isDemo: boolean;
  }[];
}

const PRODUCT_SELECT = `
  id, slug, name, brand, description, long_description, category_id, gender, fabric_composition, closure_type,
  has_cords, care_codes, safety_tags, fit_type, usage_warning, origin_country, model_info,
  price_kurus, compare_at_kurus, is_demo,
  categories ( slug, name_tr ),
  product_colors ( id, name, hex, pattern, sort_order ),
  product_variants ( id, color_id, size, sku, stock_qty, is_active, price_override_kurus, chest_cm, length_cm, sleeve_cm ),
  product_images ( id, color_id, url, alt_text, blurhash, sort_order ),
  product_certificates ( id, kind, title, file_url, is_demo )
`;

function artKindFor(categorySlug: string): ArtKind {
  const m =
    /(body|tulum|sweatshirt|pantolon|elbise|mont|pijama|t-shirt|sapka|corap|bandana|battaniye)$/.exec(
      categorySlug,
    );
  if (m && (ART_KINDS as readonly string[]).includes(m[1]!)) return m[1] as ArtKind;
  return categorySlug.includes('set') ? 'set' : 'body';
}

export async function fetchProduct(slug: string): Promise<ProductDetail | null> {
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw new Error('product_request_failed', { cause: error });
  if (!data) return null;
  const cat = data.categories as unknown as { slug: string; name_tr: string } | null;
  const colors = [...(data.product_colors ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  return {
    id: data.id,
    slug: data.slug,
    name: data.name,
    brand: data.brand,
    description: data.description,
    longDescription: data.long_description,
    categoryId: data.category_id,
    categorySlug: cat?.slug ?? '',
    categoryName: cat?.name_tr ?? '',
    gender: data.gender,
    artKind: artKindFor(cat?.slug ?? ''),
    fabric: data.fabric_composition,
    closure: data.closure_type,
    hasCords: data.has_cords,
    careCodes: data.care_codes,
    safetyTags: data.safety_tags,
    fitType: data.fit_type,
    usageWarning: data.usage_warning,
    originCountry: data.origin_country,
    modelInfo: data.model_info,
    priceKurus: data.price_kurus,
    compareAtKurus: data.compare_at_kurus,
    isDemo: data.is_demo,
    colors: colors.map((c) => ({ id: c.id, name: c.name, hex: c.hex, pattern: c.pattern })),
    variants: (data.product_variants ?? [])
      .filter((v) => (SIZE_CODES as readonly string[]).includes(v.size))
      .map((v) => ({
        id: v.id,
        colorId: v.color_id,
        size: v.size as SizeCode,
        sku: v.sku,
        stockQty: v.stock_qty,
        isActive: v.is_active,
        priceOverrideKurus: v.price_override_kurus,
        chestCm: v.chest_cm,
        lengthCm: v.length_cm,
        sleeveCm: v.sleeve_cm,
      })),
    images: [...(data.product_images ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((i) => ({
        id: i.id,
        colorId: i.color_id,
        url: i.url,
        alt: i.alt_text,
        blurhash: i.blurhash,
      })),
    certificates: (data.product_certificates ?? []).map((c) => ({
      id: c.id,
      kind: c.kind,
      title: c.title,
      fileUrl: c.file_url,
      isDemo: c.is_demo,
    })),
  };
}

export interface ReviewStats {
  count: number;
  avg: number;
  distribution: [number, number, number, number, number]; // 5→1
  fit: { small: number; true_to_size: number; large: number };
}

export async function fetchReviewStats(productId: string): Promise<ReviewStats> {
  const { data, error } = await supabase
    .from('product_review_stats')
    .select('*')
    .eq('product_id', productId)
    .maybeSingle();
  if (error) throw new Error('review_stats_failed', { cause: error });
  return {
    count: data?.review_count ?? 0,
    avg: Number(data?.rating_avg ?? 0),
    distribution: [data?.r5 ?? 0, data?.r4 ?? 0, data?.r3 ?? 0, data?.r2 ?? 0, data?.r1 ?? 0],
    fit: {
      small: data?.fit_small ?? 0,
      true_to_size: data?.fit_true ?? 0,
      large: data?.fit_large ?? 0,
    },
  };
}

export interface Review {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  size: SizeCode | null;
  fit: 'small' | 'true_to_size' | 'large' | null;
  childHeightCm: number | null;
  childWeightKg: number | null;
  verified: boolean;
  createdAt: string;
}

export async function fetchReviews(productId: string, size: SizeCode | null): Promise<Review[]> {
  let q = supabase
    .from('reviews')
    .select(
      'id,rating,title,body,size,fit_feedback,child_height_cm,child_weight_kg,is_verified_purchase,created_at',
    )
    .eq('product_id', productId)
    .eq('status', 'approved');
  if (size) q = q.eq('size', size);
  // Fotoğraflı yorumlar öne çıkar (spec §5.5) — fotoğraf yükleme Faz 4'te; şimdilik en yeniler.
  const { data, error } = await q.order('created_at', { ascending: false }).limit(20);
  if (error) throw new Error('reviews_failed', { cause: error });
  return data.map((r) => ({
    id: r.id,
    rating: r.rating,
    title: r.title,
    body: r.body,
    size: r.size,
    fit: r.fit_feedback,
    childHeightCm: r.child_height_cm,
    childWeightKg: r.child_weight_kg,
    verified: r.is_verified_purchase,
    createdAt: r.created_at,
  }));
}

/** Stok gelince haber ver (spec §5.5). Yalnızca giriş yapmış kullanıcı; RLS sahibini doğrular. */
export async function createStockAlert(userId: string, variantId: string): Promise<void> {
  const { error } = await supabase
    .from('stock_alerts')
    .upsert({ user_id: userId, variant_id: variantId, notified_at: null });
  if (error) throw new Error('stock_alert_failed', { cause: error });
}

export const productKeys = {
  detail: (slug: string) => ['product', slug] as const,
  stats: (id: string) => ['product', 'stats', id] as const,
  reviews: (id: string, size: SizeCode | null) => ['product', 'reviews', id, size] as const,
};

export function useProduct(slug: string) {
  return useQuery({ queryKey: productKeys.detail(slug), queryFn: () => fetchProduct(slug) });
}

export function useReviewStats(productId: string | undefined) {
  return useQuery({
    queryKey: productKeys.stats(productId ?? ''),
    queryFn: () => fetchReviewStats(productId!),
    enabled: !!productId,
  });
}

export function useReviews(productId: string | undefined, size: SizeCode | null) {
  return useQuery({
    queryKey: productKeys.reviews(productId ?? '', size),
    queryFn: () => fetchReviews(productId!, size),
    enabled: !!productId,
  });
}
