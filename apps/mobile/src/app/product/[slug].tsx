import { sizeOptionsForColor, type SizeCode } from '@tuny/domain';
import * as Haptics from 'expo-haptics';
import * as Linking from 'expo-linking';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Bell, Heart, PackageSearch, Share2 } from '@/components/ui/icons';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProductRail } from '@/components/product/ProductRail';
import {
  Badge,
  BottomSheet,
  Button,
  IconButton,
  PriceTag,
  Screen,
  Skeleton,
  StateView,
  Text,
  toast,
} from '@/components/ui';
import { useUserId } from '@/features/auth/session';
import { AddedToCartSheet, type AddedItem } from '@/features/cart/AddedToCartSheet';
import { CartButton } from '@/features/cart/CartButton';
import { useCart } from '@/features/cart/store';
import { ProductDetails } from '@/features/catalog/components/pdp/ProductDetails';
import { ProductGallery } from '@/features/catalog/components/pdp/ProductGallery';
import { ReviewsSection } from '@/features/catalog/components/pdp/ReviewsSection';
import { SizeFinderSheet } from '@/features/catalog/components/pdp/SizeFinderSheet';
import { ColorPicker, SizePicker } from '@/features/catalog/components/pdp/VariantPicker';
import { photoForColor, pickDefaultColorId } from '@/features/catalog/media';
import { createStockAlert, useProduct, useReviewStats } from '@/features/catalog/product-api';
import { useCardsByIds, useCompleteTheLook } from '@/features/catalog/queries';
import { useRecent } from '@/features/catalog/recent';
import { useFavorites } from '@/features/favorites/favorites';
import { useIsOnline } from '@/lib/network';
import { useTheme } from '@/theme/theme';

function PdpSkeleton() {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.space[4] }}>
      <Skeleton aspectRatio={theme.layout.productImageAspect} radius="none" />
      <View style={{ paddingHorizontal: theme.gutter, gap: theme.space[3] }}>
        <Skeleton height={theme.space[6]} width="70%" />
        <Skeleton height={theme.space[5]} width="30%" />
        <Skeleton height={theme.space[12]} />
        <Skeleton height={theme.space[12]} />
      </View>
    </View>
  );
}

/**
 * Ürün detay sayfası (spec §5.5 — en kritik ekran). Sıra: galeri → başlık/fiyat → renk → beden
 * → (sabit alt bar: sepete ekle + favori) → açıklama/bilgiler → kargo/iade → yorumlar →
 * kombini tamamla → son gezilenler.
 */
export default function ProductScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const online = useIsOnline();
  const product = useProduct(slug);
  const p = product.data;
  const stats = useReviewStats(p?.id);
  const { isFavorite, toggle } = useFavorites();
  const uid = useUserId();
  const addViewed = useRecent((s) => s.addViewed);
  const addToCartStore = useCart((s) => s.add);
  const [added, setAdded] = useState<AddedItem | null>(null);
  const viewed = useRecent((s) => s.viewed);

  const [pickedColorId, setColorId] = useState<string | null>(null);
  const [pickedSize, setSize] = useState<SizeCode | null>(null);
  const [sizeError, setSizeError] = useState(false);
  const [finderOpen, setFinderOpen] = useState(false);
  const [notifySize, setNotifySize] = useState<SizeCode | null>(null);
  const [installmentsOpen, setInstallmentsOpen] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const sizeY = useRef(0);

  useEffect(() => {
    if (p) addViewed(p.id);
  }, [p, addViewed]);

  // Kullanıcı renk seçmediyse stoğu olan ilk renk (render sırasında türetilir).
  const colorId = pickedColorId ?? (p ? pickDefaultColorId(p.colors, p.variants, p.images) : null);
  const color = p?.colors.find((c) => c.id === colorId);
  const options = useMemo(
    () => (p && colorId ? sizeOptionsForColor(p.variants, colorId) : []),
    [p, colorId],
  );
  // Seçili beden yeni renkte yoksa ya da stoğu bittiyse seçim düşer.
  const size = options.some((o) => o.size === pickedSize && o.stock.kind !== 'out')
    ? pickedSize
    : null;
  const selected = options.find((o) => o.size === size);
  const variant = p?.variants.find((v) => v.id === selected?.variantId) ?? null;
  const price = variant?.priceOverrideKurus ?? p?.priceKurus ?? 0;

  const look = useCompleteTheLook(p?.id, p?.artKind ?? '', p?.gender ?? 'unisex');
  const recentIds = useMemo(
    () => viewed.filter((id) => id !== p?.id).slice(0, 10),
    [viewed, p?.id],
  );
  const recent = useCardsByIds(recentIds);

  const onSelectSize = (s: SizeCode) => {
    const opt = options.find((o) => o.size === s);
    setSizeError(false);
    if (opt?.stock.kind === 'out') {
      setNotifySize(s); // stoksuz beden: "Stok gelince haber ver" (spec §5.5)
      return;
    }
    void Haptics.selectionAsync();
    setSize(s);
  };

  const addToCart = () => {
    if (!size || !variant) {
      // Spec §5.5: beden seçilmeden basılırsa beden alanına kaydır + titreşim
      setSizeError(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      scrollRef.current?.scrollTo({
        y: Math.max(0, sizeY.current - theme.space[16]),
        animated: true,
      });
      return;
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const before = useCart.getState().lines.find((l) => l.variantId === variant.id)?.qty ?? 0;
    const imageUrl = photoForColor(p!.images, color?.id);
    const after = addToCartStore(
      {
        variantId: variant.id,
        productId: p!.id,
        slug: p!.slug,
        name: p!.name,
        colorName: color?.name ?? '',
        colorHex: color?.hex ?? '',
        size,
        artKind: p!.artKind,
        imageUrl,
        unitPriceKurus: price,
        qty: 1,
      },
      variant.stockQty, // gösterim sınırı; nihai stok kontrolü sunucuda
    );
    if (after > before) {
      // Onay penceresi: "Sepete git" / "Alışverişe devam et"
      setAdded({
        name: p!.name,
        colorName: color?.name ?? '',
        sizeLabel: t(`size.${size}`),
        unitPriceKurus: price,
        imageUrl,
      });
    } else {
      toast(t('cart.addedLimited', { count: variant.stockQty }));
    }
  };

  const share = () => {
    if (!p) return;
    const url = Linking.createURL(`product/${p.slug}`);
    void Share.share({ message: `${t('product.shareMessage', { name: p.name })}\n${url}`, url });
  };

  const notifyVariantId = notifySize ? options.find((o) => o.size === notifySize)?.variantId : null;
  const saveAlert = async () => {
    if (!uid || !notifyVariantId) return;
    try {
      await createStockAlert(uid, notifyVariantId);
      toast(t('product.notifySaved'));
    } catch {
      toast(t('state.errorBody'));
    }
    setNotifySize(null);
  };

  let content;
  if (product.isPending) content = <PdpSkeleton />;
  else if (product.isError)
    content = (
      <StateView kind={online ? 'error' : 'offline'} onAction={() => void product.refetch()} />
    );
  else if (!p)
    content = (
      <StateView
        kind="empty"
        icon={PackageSearch}
        title={t('product.notFoundTitle')}
        body={t('product.notFoundBody')}
        actionLabel={t('placeholder.favoritesCta')}
        onAction={() => router.replace('/')}
      />
    );
  else
    content = (
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{
          paddingBottom: theme.space[16] * 2 + insets.bottom,
          gap: theme.space[6],
        }}
      >
        <ProductGallery name={p.name} images={p.images} color={color} />

        <View style={{ paddingHorizontal: theme.gutter, gap: theme.space[6] }}>
          <View style={{ gap: theme.space[2] }}>
            {p.isDemo ? <Badge label={t('common.demo')} tone="brand" /> : null}
            <Text variant="caption" color="textSecondary">
              {p.brand}
            </Text>
            <Text variant="title">{p.name}</Text>
            <PriceTag price={price} compareAt={p.compareAtKurus} size="lg" showPercent />
            <Pressable
              accessibilityRole="button"
              onPress={() => setInstallmentsOpen(true)}
              hitSlop={theme.space[2]}
            >
              <Text variant="label" color="primaryStrong">
                {t('product.installments')}
              </Text>
            </Pressable>
          </View>

          <ColorPicker colors={p.colors} selectedId={colorId} onSelect={setColorId} />

          <View onLayout={(e) => (sizeY.current = e.nativeEvent.layout.y)}>
            <SizePicker
              options={options}
              selected={size}
              onSelect={onSelectSize}
              onFindSize={() => setFinderOpen(true)}
              fit={stats.data?.fit}
              error={sizeError}
            />
          </View>

          <ProductDetails product={p} variant={variant} />
          <ReviewsSection productId={p.id} sizes={options.map((o) => o.size)} />
        </View>

        <ProductRail
          title={t('product.completeTheLook')}
          cards={look.data}
          loading={look.isPending}
        />
        <ProductRail
          title={t('product.recentlyViewed')}
          cards={recent.data}
          loading={recent.isPending && recentIds.length > 0}
        />
      </ScrollView>
    );

  const fav = p ? isFavorite(p.id) : false;

  return (
    <Screen padded={false} edges={['left', 'right']}>
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => (
            <View style={{ flexDirection: 'row' }}>
              {p ? <IconButton icon={Share2} label={t('product.share')} onPress={share} /> : null}
              <CartButton />
            </View>
          ),
        }}
      />
      {content}

      {p ? (
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.space[3],
            paddingHorizontal: theme.gutter,
            paddingTop: theme.space[3],
            paddingBottom: insets.bottom + theme.space[3],
            backgroundColor: theme.colors.background,
            borderTopWidth: theme.borderWidth.hairline,
            borderTopColor: theme.colors.border,
          }}
        >
          <View style={{ flex: 1 }}>
            <Button
              label={size ? t('product.addToCart') : t('product.selectSize')}
              size="lg"
              fullWidth
              haptic={false}
              // Beden seçilmeden de dokunulabilir; dokunuş beden alanına yönlendirir (spec §5.5).
              variant={size ? 'primary' : 'secondary'}
              accessibilityHint={size ? undefined : t('product.sizeRequired')}
              onPress={addToCart}
            />
          </View>
          <IconButton
            icon={Heart}
            label={fav ? t('product.favoriteRemove') : t('product.favoriteAdd')}
            accessibilityState={{ selected: fav }}
            color={fav ? 'priceSale' : 'textPrimary'}
            filled={fav}
            onPress={() => {
              toggle(p.id);
              toast(fav ? t('favorites.removed') : t('favorites.added'));
            }}
          />
        </View>
      ) : null}

      {p ? (
        <SizeFinderSheet
          visible={finderOpen}
          onClose={() => setFinderOpen(false)}
          available={options.filter((o) => o.stock.kind !== 'out').map((o) => o.size)}
          onSelect={onSelectSize}
        />
      ) : null}

      <AddedToCartSheet item={added} onClose={() => setAdded(null)} />
      <BottomSheet
        visible={notifySize !== null}
        onClose={() => setNotifySize(null)}
        title={notifySize ? t('product.notifyTitle', { size: t(`size.${notifySize}`) }) : ''}
        scroll={false}
      >
        <Text color="textSecondary">{t('product.notifyBody')}</Text>
        {uid ? (
          <Button
            label={t('product.notifyMe')}
            icon={Bell}
            fullWidth
            onPress={() => void saveAlert()}
          />
        ) : (
          <View style={{ gap: theme.space[3] }}>
            <Text variant="caption">{t('product.notifyLogin')}</Text>
            <Button
              label={t('auth.signIn')}
              fullWidth
              onPress={() => {
                setNotifySize(null);
                router.push({ pathname: '/sign-in', params: { redirect: `/product/${slug}` } });
              }}
            />
          </View>
        )}
      </BottomSheet>

      <BottomSheet
        visible={installmentsOpen}
        onClose={() => setInstallmentsOpen(false)}
        title={t('product.installments')}
        scroll={false}
      >
        <Text>{t('product.installmentsBody')}</Text>
      </BottomSheet>
    </Screen>
  );
}
