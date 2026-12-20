import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Screen, Text } from '@/components/ui';
import { isPhotoUrl } from '@/features/catalog/media';
import { ProductListing } from '@/features/catalog/components/ProductListing';
import { useCollections } from '@/features/catalog/queries';
import { useCatalogQuery } from '@/features/catalog/use-catalog-query';
import { useTheme } from '@/theme/theme';

/** Koleksiyon kapağı oranı (yatay şerit). */
const COVER_ASPECT = 16 / 9;

/** Koleksiyon sayfası (spec §4.2: Keşfet → Koleksiyon sayfası): kapak görseli + açıklama + ürünler. */
export default function CollectionScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const theme = useTheme();
  const collections = useCollections();
  const col = collections.data?.find((c) => c.slug === slug);
  const [query, setQuery] = useCatalogQuery({ collectionSlug: slug });
  const cover = isPhotoUrl(col?.coverUrl) ? col!.coverUrl : null;

  const header =
    cover || col?.subtitle ? (
      <View
        style={{ paddingHorizontal: theme.gutter, paddingTop: theme.space[2], gap: theme.space[3] }}
      >
        {cover ? (
          <Image
            source={{ uri: cover }}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={theme.motion.duration.base}
            accessible
            accessibilityRole="image"
            // Alt metin yoksa koleksiyon adı kullanılır (spec §7).
            accessibilityLabel={col?.coverAlt ?? col?.title}
            accessibilityIgnoresInvertColors
            style={{
              aspectRatio: COVER_ASPECT,
              borderRadius: theme.radius.card,
              backgroundColor: theme.colors.imageBackdrop,
            }}
          />
        ) : null}
        {col?.subtitle ? <Text color="textSecondary">{col.subtitle}</Text> : null}
      </View>
    ) : (
      <View />
    );

  return (
    <Screen padded={false} edges={['left', 'right']}>
      <Stack.Screen options={{ title: col?.title ?? '' }} />
      <ProductListing query={query} onQueryChange={setQuery} header={header} />
    </Screen>
  );
}
