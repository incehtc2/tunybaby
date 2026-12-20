import { defaultColorId, type VariantLite } from '@tuny/domain';

/**
 * Gerçek görsel mi (Supabase Storage, https), yoksa demo:// çizim anahtarı / boş mu.
 * Gerçek görsel yoksa ürün çizimi gösterilir (spec §1.2).
 */
export function isPhotoUrl(url: string | null | undefined): url is string {
  return !!url && /^https:\/\//.test(url);
}

/**
 * PDP varsayılan rengi. Öncelik: görseli olan ve stokta bulunan renk → stokta bulunan renk → ilk renk.
 * Böylece kartta fotoğrafıyla görünen ürün, detayda da aynı fotoğrafla açılır.
 * Rengi belirtilmemiş görseller (colorId null) tüm renklere aittir; bu durumda stok kuralı geçerlidir.
 */
export function pickDefaultColorId(
  colors: readonly { id: string }[],
  variants: readonly VariantLite[],
  images: readonly { colorId: string | null; url: string }[],
): string | null {
  const withPhoto = new Set(
    images.filter((i) => i.colorId && isPhotoUrl(i.url)).map((i) => i.colorId as string),
  );
  const inStock = (id: string) =>
    variants.some((v) => v.colorId === id && v.isActive && v.stockQty > 0);
  const photoInStock = colors.find((c) => withPhoto.has(c.id) && inStock(c.id));
  return photoInStock?.id ?? defaultColorId(colors, variants);
}
