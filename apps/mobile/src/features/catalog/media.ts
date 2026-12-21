import { defaultColorId, type VariantLite } from '@tuny/domain';

/**
 * Gerçek görsel mi (https: Supabase Storage veya GitHub'daki demo görselleri), yoksa eski demo:// anahtarı /
 * boş mu. Gerçek görsel yoksa sade marka yer tutucusu gösterilir.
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

/**
 * Seçili rengin ilk fotoğrafı (sepet satırı küçük görseli için). Galeriyle aynı öncelik:
 * rengin kendi görselleri → rengi belirtilmemiş görseller → ürünün ilk görseli.
 */
export function photoForColor(
  images: readonly { colorId: string | null; url: string }[],
  colorId: string | null | undefined,
): string | null {
  const photos = images.filter((i) => isPhotoUrl(i.url));
  return (
    photos.find((i) => i.colorId === colorId)?.url ??
    photos.find((i) => i.colorId === null)?.url ??
    photos[0]?.url ??
    null
  );
}
