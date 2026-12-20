import { Image } from 'expo-image';
import { memo } from 'react';
import { View } from 'react-native';
import { isPhotoUrl } from '@/features/catalog/media';
import type { ArtKind } from '@/features/catalog/types';
import { useTheme } from '@/theme/theme';
import { ProductArt } from './ProductArt';

export interface ProductImageProps {
  url: string | null;
  blurhash?: string | null;
  /** Alt metin: ürün adı + renk + kısa tanım (spec §7). */
  alt: string;
  artKind: ArtKind;
  artColor: string;
  /** Soluk görünüm (tükenen ürün kartı, spec §5.3). */
  dimmed?: boolean;
  aspectRatio?: number;
}

/**
 * Ürün görseli: gerçek görsel varsa expo-image (bellek+disk önbelleği, blurhash ile blur-up
 * önizleme, spec §8); yoksa sade ürün çizimi.
 */
export const ProductImage = memo(function ProductImage({
  url,
  blurhash,
  alt,
  artKind,
  artColor,
  dimmed,
  aspectRatio,
}: ProductImageProps) {
  const theme = useTheme();
  const real = isPhotoUrl(url);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={alt}
      style={{
        aspectRatio: aspectRatio ?? theme.layout.productImageAspect,
        borderRadius: theme.radius.card,
        overflow: 'hidden',
        backgroundColor: theme.colors.imageBackdrop,
        opacity: dimmed ? 0.5 : 1,
      }}
    >
      {real ? (
        <Image
          source={{ uri: url }}
          placeholder={blurhash ? { blurhash } : undefined}
          contentFit="cover"
          transition={theme.motion.duration.base}
          cachePolicy="memory-disk"
          recyclingKey={url}
          style={{ flex: 1 }}
        />
      ) : (
        <ProductArt kind={artKind} color={artColor} />
      )}
    </View>
  );
});
