import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { FilterChip, Screen } from '@/components/ui';
import { ProductListing } from '@/features/catalog/components/ProductListing';
import { useCategories } from '@/features/catalog/queries';
import type { CategoryNode } from '@/features/catalog/types';
import { useCatalogQuery } from '@/features/catalog/use-catalog-query';
import { useTheme } from '@/theme/theme';

function findNode(nodes: CategoryNode[], slug: string): CategoryNode | null {
  for (const n of nodes) {
    if (n.slug === slug) return n;
    const found = findNode(n.children, slug);
    if (found) return found;
  }
  return null;
}

/** Kategori ürün listesi (spec §4.2: Kategoriler → Ürün listesi). Alt kategoriler üstte çip. */
export default function CategoryScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const theme = useTheme();
  const { t } = useTranslation();
  const { tree } = useCategories();
  const node = useMemo(() => findNode(tree, slug), [tree, slug]);
  const [query, setQuery] = useCatalogQuery({ categorySlug: slug });

  const header = node?.children.length ? (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={t('catalog.subcategories')}
      contentContainerStyle={{
        gap: theme.space[2],
        paddingHorizontal: theme.gutter,
        paddingTop: theme.space[2],
      }}
    >
      {node.children.map((c) => (
        <FilterChip key={c.id} label={c.name} onPress={() => router.push(`/category/${c.slug}`)} />
      ))}
    </ScrollView>
  ) : (
    <View />
  );

  return (
    <Screen padded={false} edges={['left', 'right']}>
      <Stack.Screen options={{ title: node?.name ?? '' }} />
      <ProductListing query={query} onQueryChange={setQuery} header={header} />
    </Screen>
  );
}
