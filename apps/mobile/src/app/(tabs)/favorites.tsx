import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { Heart } from '@/components/ui/icons';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, View } from 'react-native';
import { ProductCard } from '@/components/product/ProductCard';
import { Screen, Skeleton, StateView, Text } from '@/components/ui';
import { useUserId } from '@/features/auth/session';
import { useCardsByIds } from '@/features/catalog/queries';
import { useFavorites } from '@/features/favorites/favorites';
import { useIsOnline } from '@/lib/network';
import { useTheme } from '@/theme/theme';

/**
 * Favoriler (spec §5.6): ızgara, aynı ürün kartı; stokta olmayan ürün gri kart.
 * Misafir favorileri cihazda; giriş yapınca hesapla birleşir.
 * TODO(spec): Çoklu seçimle toplu sepete ekleme Faz 3'te (sepet) eklenecek.
 */
export default function FavoritesScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const online = useIsOnline();
  const uid = useUserId();
  const { ids, isFavorite, toggle, isLoading } = useFavorites();
  const cards = useCardsByIds(ids);
  const open = useCallback((slug: string) => router.push(`/product/${slug}`), []);
  // Pasifleştirilen ürünler listeden düşer (RLS) — kartı olmayan kimlik gösterilmez.
  const data = (cards.data ?? []).filter((c) => ids.includes(c.id));

  let body = null;
  if (isLoading || (ids.length > 0 && cards.isPending)) {
    body = (
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.space[4],
          paddingHorizontal: theme.gutter,
        }}
      >
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={{ width: '47%' }}>
            <Skeleton aspectRatio={theme.layout.productImageAspect} radius="card" />
          </View>
        ))}
      </View>
    );
  } else if (cards.isError && !data.length) {
    body = <StateView kind={online ? 'error' : 'offline'} onAction={() => void cards.refetch()} />;
  } else if (!ids.length) {
    body = (
      <StateView
        kind="empty"
        icon={Heart}
        title={t('placeholder.favoritesTitle')}
        body={t('placeholder.favoritesBody')}
        actionLabel={t('placeholder.favoritesCta')}
        onAction={() => router.push('/')}
      />
    );
  }

  return (
    <Screen padded={false}>
      <FlashList
        data={body ? [] : data}
        numColumns={2}
        keyExtractor={(c) => c.id}
        ListHeaderComponent={
          <View
            style={{
              paddingHorizontal: theme.space[2],
              paddingVertical: theme.space[4],
              gap: theme.space[2],
            }}
          >
            <Text variant="title">{t('favorites.title')}</Text>
            {ids.length ? (
              <Text variant="caption" color="textSecondary">
                {t('favorites.count', { count: ids.length })}
              </Text>
            ) : null}
            {!uid && ids.length ? (
              <Text variant="caption" color="textSecondary">
                {t('favorites.loginHint')}
              </Text>
            ) : null}
            {body}
          </View>
        }
        contentContainerStyle={{
          paddingHorizontal: theme.gutter - theme.space[2],
          paddingBottom: theme.space[8],
        }}
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: theme.space[2], paddingBottom: theme.space[6] }}>
            <ProductCard
              card={item}
              isFavorite={isFavorite(item.id)}
              onToggleFavorite={toggle}
              onPress={open}
            />
          </View>
        )}
        refreshControl={
          <RefreshControl
            refreshing={cards.isRefetching}
            onRefresh={() => void cards.refetch()}
            tintColor={theme.colors.primaryStrong}
            colors={[theme.colors.primaryStrong]}
          />
        }
      />
    </Screen>
  );
}
