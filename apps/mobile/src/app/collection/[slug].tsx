import { Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Screen, Text } from '@/components/ui';
import { ProductListing } from '@/features/catalog/components/ProductListing';
import { useCollections } from '@/features/catalog/queries';
import { useCatalogQuery } from '@/features/catalog/use-catalog-query';
import { useTheme } from '@/theme/theme';

/** Koleksiyon sayfası (spec §4.2: Keşfet → Koleksiyon sayfası). */
export default function CollectionScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const theme = useTheme();
  const collections = useCollections();
  const col = collections.data?.find((c) => c.slug === slug);
  const [query, setQuery] = useCatalogQuery({ collectionSlug: slug });

  const header = col?.subtitle ? (
    <View style={{ paddingHorizontal: theme.gutter, paddingTop: theme.space[2] }}>
      <Text color="textSecondary">{col.subtitle}</Text>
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
