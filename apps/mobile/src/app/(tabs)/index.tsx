import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { Check, Search } from '@/components/ui/icons';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CategoryIcon } from '@/components/product/CategoryIcon';
import { ImagePlaceholder } from '@/components/product/ImagePlaceholder';
import { ProductRail } from '@/components/product/ProductRail';
import { Screen, SectionHeader, StateView, Text } from '@/components/ui';
import { BrandLogo } from '@/components/BrandLogo';
import { CartButton } from '@/features/cart/CartButton';
import { HomeHero } from '@/features/catalog/components/HomeHero';
import { HeroCarousel } from '@/features/catalog/components/HeroCarousel';
import { isPhotoUrl } from '@/features/catalog/media';
import {
  useBanners,
  useCardsByIds,
  useCategories,
  useCollections,
  useSortedCards,
} from '@/features/catalog/queries';
import { useRecent } from '@/features/catalog/recent';
import { useFavorites } from '@/features/favorites/favorites';
import { useIsOnline } from '@/lib/network';
import { useTheme } from '@/theme/theme';

/**
 * Keşfet / ana sayfa (spec §5.2), sırasıyla:
 * üst bar → kampanya banner'ı → hızlı kategoriler → yeni gelenler → koleksiyonlar →
 * sana özel / çok satanlar → marka hikâyesi.
 */
export default function DiscoverScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  // Koyu üst çubukta durum çubuğu simgeleri açık renk; sayfadan çıkınca tema varsayılanına döner.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle(theme.scheme === 'dark' ? 'light' : 'dark');
    }, [theme.scheme]),
  );
  const { t } = useTranslation();
  const online = useIsOnline();
  const banners = useBanners();
  const categories = useCategories();
  const collections = useCollections();
  const newest = useSortedCards('newest', 10);
  const bestSellers = useSortedCards('best_selling', 10);
  const viewed = useRecent((s) => s.viewed);
  const { ids: favIds } = useFavorites();

  // "Sana özel": son gezilen + favoriler; ikisi de boşsa "Çok satanlar" (spec §5.2).
  const personalIds = useMemo(
    () => [...new Set([...viewed, ...favIds])].slice(0, 10),
    [viewed, favIds],
  );
  const personal = useCardsByIds(personalIds);
  const hasPersonal = personalIds.length > 0;

  const refreshing = banners.isRefetching || newest.isRefetching;
  const refresh = () => {
    void banners.refetch();
    void newest.refetch();
    void bestSellers.refetch();
    void collections.refetch();
    void categories.refetch();
  };

  const allFailed = banners.isError && newest.isError && !newest.data;
  const storyPoints = t('home.storyPoints', { returnObjects: true }) as readonly string[];

  return (
    <Screen padded={false} edges={['left', 'right']}>
      {/* Üst bar: koyu zemin üzerinde altın logo (kabartma etkisi), arama alanı, sepet.
          Zemin durum çubuğunun altına kadar uzanır. */}
      <View
        style={{
          paddingHorizontal: theme.gutter,
          paddingTop: insets.top + theme.space[3],
          paddingBottom: theme.space[4],
          gap: theme.space[3],
          backgroundColor: theme.colors.brandBar,
        }}
      >
        <View
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <BrandLogo height={40} header color="onBrandBar" />
          <CartButton color="onBrandBar" />
        </View>
        <Pressable
          accessibilityRole="search"
          accessibilityLabel={t('home.searchPlaceholder')}
          onPress={() => router.push('/search')}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.space[2],
            minHeight: theme.control.heightMd,
            paddingHorizontal: theme.space[4],
            borderRadius: theme.radius.pill,
            backgroundColor: theme.colors.surface,
          }}
        >
          <Search
            size={theme.iconSize.md}
            color={theme.colors.textSecondary}
            strokeWidth={theme.iconStroke}
          />
          <Text color="textSecondary">{t('home.searchPlaceholder')}</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingVertical: theme.space[5], gap: theme.space[8] }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={theme.colors.primaryStrong}
            colors={[theme.colors.primaryStrong]}
          />
        }
      >
        {/* Karşılama alanı uygulamaya gömülü; veri gelmese de görünür. */}
        <HomeHero />

        {allFailed ? (
          <StateView kind={online ? 'error' : 'offline'} onAction={refresh} />
        ) : (
          <>
            <HeroCarousel banners={banners.data} loading={banners.isPending} />

            {categories.tree.length ? (
              <View style={{ gap: theme.space[3] }}>
                <SectionHeader title={t('home.quickCategories')} />
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: theme.gutter, gap: theme.space[4] }}
                >
                  {categories.tree.map((c) => (
                    <Pressable
                      key={c.id}
                      accessibilityRole="link"
                      accessibilityLabel={c.name}
                      onPress={() => router.push(`/category/${c.slug}`)}
                      style={{
                        alignItems: 'center',
                        gap: theme.space[2],
                        width: theme.space[16] + theme.space[2],
                      }}
                    >
                      <CategoryIcon name={c.icon} size="lg" />
                      <Text variant="caption" align="center" numberOfLines={2}>
                        {c.name}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            <ProductRail
              title={t('home.newArrivals')}
              cards={newest.data}
              loading={newest.isPending}
            />

            {collections.data?.length ? (
              <View style={{ gap: theme.space[3] }}>
                <SectionHeader title={t('home.collections')} />
                <View style={{ paddingHorizontal: theme.gutter, gap: theme.space[3] }}>
                  {collections.data.map((c) => (
                    <Pressable
                      key={c.id}
                      accessibilityRole="link"
                      accessibilityLabel={[c.title, c.subtitle].filter(Boolean).join('. ')}
                      onPress={() => router.push(`/collection/${c.slug}`)}
                      style={({ pressed }) => ({
                        flexDirection: 'row',
                        minHeight: theme.space[16] * 2,
                        borderRadius: theme.radius.card,
                        overflow: 'hidden',
                        backgroundColor: theme.colors.surface,
                        opacity: pressed ? 0.85 : 1,
                      })}
                    >
                      <View
                        style={{
                          flex: 1,
                          padding: theme.space[5],
                          justifyContent: 'center',
                          gap: theme.space[1],
                        }}
                      >
                        <Text variant="subheading">{c.title}</Text>
                        {c.subtitle ? (
                          <Text variant="caption" color="textSecondary">
                            {c.subtitle}
                          </Text>
                        ) : null}
                      </View>
                      <View style={{ width: '40%', backgroundColor: theme.colors.imageBackdrop }}>
                        {isPhotoUrl(c.coverUrl) ? (
                          // Kart etiketi başlık ve alt başlığı zaten okur; kapak dekoratiftir.
                          <Image
                            source={{ uri: c.coverUrl }}
                            contentFit="cover"
                            cachePolicy="memory-disk"
                            accessibilityIgnoresInvertColors
                            style={{ flex: 1 }}
                          />
                        ) : (
                          <ImagePlaceholder compact />
                        )}
                      </View>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}

            {hasPersonal ? (
              <ProductRail
                title={t('home.forYou')}
                cards={personal.data}
                loading={personal.isPending}
              />
            ) : (
              <ProductRail
                title={t('home.bestSellers')}
                cards={bestSellers.data}
                loading={bestSellers.isPending}
              />
            )}

            {/* Marka hikâyesi / güven şeridi */}
            <View
              style={{
                marginHorizontal: theme.gutter,
                padding: theme.space[5],
                borderRadius: theme.radius.card,
                backgroundColor: theme.colors.primarySubtle,
                gap: theme.space[3],
              }}
            >
              <Text variant="subheading">{t('home.storyTitle')}</Text>
              <Text variant="caption" color="textSecondary">
                {t('home.storyBody')}
              </Text>
              {storyPoints.map((p) => (
                <View
                  key={p}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space[2] }}
                >
                  <Check
                    size={theme.iconSize.sm}
                    color={theme.colors.primaryStrong}
                    strokeWidth={theme.iconStroke}
                  />
                  <Text variant="caption">{p}</Text>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
