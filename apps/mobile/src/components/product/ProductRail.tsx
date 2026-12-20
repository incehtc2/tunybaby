import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { SectionHeader, Skeleton } from '@/components/ui';
import type { ProductCard as Card } from '@/features/catalog/types';
import { useFavorites } from '@/features/favorites/favorites';
import { useTheme } from '@/theme/theme';
import { ProductCard } from './ProductCard';

/** Yatay ürün listesi (ana sayfa "Yeni gelenler", PDP "Kombini tamamla" vb.). */
export function ProductRail({
  title,
  cards,
  loading,
  actionLabel,
  onAction,
}: {
  title: string;
  cards: Card[] | undefined;
  loading?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const theme = useTheme();
  const { isFavorite, toggle } = useFavorites();
  const open = useCallback((slug: string) => router.push(`/product/${slug}`), []);
  const width = theme.space[16] * 2.5;

  if (!loading && !cards?.length) return null;

  return (
    <View style={{ gap: theme.space[3] }}>
      <SectionHeader title={title} actionLabel={actionLabel} onAction={onAction} />
      {loading ? (
        <View
          style={{ flexDirection: 'row', gap: theme.space[3], paddingHorizontal: theme.gutter }}
        >
          {[0, 1, 2].map((i) => (
            <View key={i} style={{ width, gap: theme.space[2] }}>
              <Skeleton aspectRatio={theme.layout.productImageAspect} radius="card" />
              <Skeleton height={theme.space[4]} width="80%" />
              <Skeleton height={theme.space[4]} width="50%" />
            </View>
          ))}
        </View>
      ) : (
        <FlashList
          horizontal
          data={cards}
          keyExtractor={(c) => c.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: theme.gutter }}
          ItemSeparatorComponent={() => <View style={{ width: theme.space[3] }} />}
          renderItem={({ item }) => (
            <ProductCard
              card={item}
              layout="rail"
              isFavorite={isFavorite(item.id)}
              onToggleFavorite={toggle}
              onPress={open}
            />
          )}
        />
      )}
    </View>
  );
}
