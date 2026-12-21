import {
  computeTotals,
  formatMoney,
  freeShippingProgress,
  kurus,
  MAX_LINE_QTY,
  type CartLine,
} from '@tuny/domain';
import { router, Stack } from 'expo-router';
import { AlertTriangle, ShoppingBag, Trash2 } from '@/components/ui/icons';
import { memo, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { ImagePlaceholder } from '@/components/product/ImagePlaceholder';
import { ProductRail } from '@/components/product/ProductRail';
import {
  Badge,
  Button,
  IconButton,
  Input,
  ProgressBar,
  Screen,
  Skeleton,
  StateView,
  Stepper,
  Text,
  toast,
} from '@/components/ui';
import { CHECKOUT_PATH } from '@/features/auth/redirect';
import { useSession } from '@/features/auth/session';
import { getOrderSummary, useCartQuote, type Quote } from '@/features/cart/api';
import { useCart } from '@/features/cart/store';
import { useCardsByIds } from '@/features/catalog/queries';
import { useRecent } from '@/features/catalog/recent';
import { isPhotoUrl } from '@/features/catalog/media';
import { useIsOnline } from '@/lib/network';
import { useTheme } from '@/theme/theme';

type QuoteLine = Quote['lines'][number];

const LineRow = memo(function LineRow({
  line,
  quote,
}: {
  line: CartLine;
  quote: QuoteLine | undefined;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const setQty = useCart((s) => s.setQty);
  const remove = useCart((s) => s.remove);
  const serverPrice = quote?.unit_price_kurus ?? null;
  const priceChanged = serverPrice !== null && serverPrice !== line.unitPriceKurus;
  const unavailable = quote ? !quote.available || quote.stock_qty === 0 : false;
  const short = quote && !unavailable && quote.stock_qty < line.qty;
  const maxQty =
    quote && !unavailable ? Math.min(MAX_LINE_QTY, Math.max(quote.stock_qty, 1)) : MAX_LINE_QTY;

  return (
    <View
      style={{
        flexDirection: 'row',
        gap: theme.space[3],
        paddingVertical: theme.space[4],
        borderBottomWidth: theme.borderWidth.hairline,
        borderBottomColor: theme.colors.border,
        opacity: unavailable ? 0.6 : 1,
      }}
    >
      <View
        style={{
          width: theme.space[16] + theme.space[4],
          aspectRatio: theme.layout.productImageAspect,
        }}
      >
        <View
          style={{
            flex: 1,
            borderRadius: theme.radius.sm,
            overflow: 'hidden',
            backgroundColor: theme.colors.imageBackdrop,
          }}
        >
          {isPhotoUrl(line.imageUrl) ? (
            // Satırın erişilebilir adı ürün adından gelir; küçük görsel dekoratiftir.
            <Image
              source={{ uri: line.imageUrl }}
              contentFit="cover"
              cachePolicy="memory-disk"
              accessibilityIgnoresInvertColors
              style={{ flex: 1 }}
            />
          ) : (
            <ImagePlaceholder compact />
          )}
        </View>
      </View>
      <View style={{ flex: 1, gap: theme.space[1] }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: theme.space[2] }}>
          <Text
            variant="bodyStrong"
            style={{ flex: 1 }}
            numberOfLines={2}
            onPress={() => router.push(`/product/${line.slug}`)}
          >
            {line.name}
          </Text>
          <IconButton
            icon={Trash2}
            label={t('cart.remove', { name: line.name })}
            color="textSecondary"
            onPress={() => {
              remove(line.variantId);
              toast(t('cart.removed'));
            }}
          />
        </View>
        <Text variant="caption" color="textSecondary">
          {t('cart.lineMeta', {
            color: line.colorName,
            size: t(`size.${line.size}` as 'size.0-3m'),
          })}
        </Text>
        <Text variant="bodyStrong" tabular>
          {formatMoney((serverPrice ?? line.unitPriceKurus) * line.qty)}
        </Text>
        {priceChanged ? (
          <Text variant="caption" color="warning" accessibilityRole="alert">
            {t('cart.priceChanged', {
              old: formatMoney(line.unitPriceKurus),
              new: formatMoney(serverPrice!),
            })}
          </Text>
        ) : null}
        {unavailable ? (
          <Text variant="caption" color="error" accessibilityRole="alert">
            {t('cart.unavailable')}
          </Text>
        ) : short ? (
          <Text variant="caption" color="warning" accessibilityRole="alert">
            {t('cart.onlyLeft', { count: quote!.stock_qty })}
          </Text>
        ) : null}
        {!unavailable ? (
          <View style={{ marginTop: theme.space[1] }}>
            <Stepper value={line.qty} max={maxQty} onChange={(q) => setQty(line.variantId, q)} />
          </View>
        ) : null}
      </View>
    </View>
  );
});

function SummaryRow({
  label,
  value,
  strong,
  tone,
}: {
  label: string;
  value: string;
  strong?: boolean;
  tone?: 'success';
}) {
  const theme = useTheme();
  return (
    <View
      accessible
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: theme.space[1],
      }}
    >
      <Text
        variant={strong ? 'bodyStrong' : 'body'}
        color={strong ? 'textPrimary' : 'textSecondary'}
      >
        {label}
      </Text>
      <Text variant={strong ? 'subheading' : 'body'} color={tone ?? 'textPrimary'} tabular>
        {value}
      </Text>
    </View>
  );
}

/** Sepet (spec §5.7). */
export default function CartScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const online = useIsOnline();
  const {
    lines,
    couponCode,
    setCoupon,
    acceptPrices,
    setQty,
    remove,
    pendingOrder,
    setPendingOrder,
    clearAfterOrder,
  } = useCart();
  const quote = useCartQuote(lines, couponCode, online);
  const [couponInput, setCouponInput] = useState(couponCode ?? '');
  const viewed = useRecent((s) => s.viewed);
  const recent = useCardsByIds(lines.length ? [] : viewed.slice(0, 10));

  // Ödeme sırasında uygulama kapandıysa sipariş durumu sorgulanır (spec §5.8).
  useEffect(() => {
    if (!pendingOrder || !online) return;
    let cancelled = false;
    void getOrderSummary(pendingOrder.orderId, pendingOrder.accessToken)
      .then((s) => {
        if (cancelled || !s) return;
        if (s.payment_status === 'paid') {
          clearAfterOrder();
          router.replace({
            pathname: '/order-confirmation',
            params: { orderId: s.order_id, token: pendingOrder.accessToken ?? '' },
          });
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [pendingOrder, online, clearAfterOrder]);

  const quoteByVariant = useMemo(
    () => new Map((quote.data?.lines ?? []).map((l) => [l.variant_id, l])),
    [quote.data],
  );

  // Sunucu teklifi yoksa (çevrimdışı) yerel fiyatlarla tahmini toplam gösterilir.
  const totals = quote.data
    ? {
        subtotal: quote.data.totals.subtotal,
        discount: quote.data.totals.discount,
        shipping: quote.data.totals.shipping,
        grandTotal: quote.data.totals.grand_total,
      }
    : computeTotals(lines, null);
  const threshold = quote.data?.free_shipping_threshold;
  const progress = freeShippingProgress(
    totals.subtotal - totals.discount,
    threshold
      ? { freeThreshold: kurus(threshold), flatFee: kurus(quote.data?.shipping_fee ?? 0) }
      : undefined,
  );
  const coupon = quote.data?.coupon;
  const couponOk = coupon?.valid === true;

  const problems = lines.filter((l) => {
    const q = quoteByVariant.get(l.variantId);
    return q && (!q.available || q.stock_qty < l.qty);
  });
  const changedPrices = lines.filter((l) => {
    const p = quoteByVariant.get(l.variantId)?.unit_price_kurus;
    return p !== undefined && p !== null && p !== l.unitPriceKurus;
  });

  const fixStock = () => {
    for (const l of problems) {
      const q = quoteByVariant.get(l.variantId)!;
      if (!q.available || q.stock_qty === 0) remove(l.variantId);
      else setQty(l.variantId, q.stock_qty);
    }
  };

  // Ödeme adımı girişi zorunlu tutar; giriş yapmamışsa giriş ekranı açılır ve sonra ödemeye dönülür.
  const openCheckout = () =>
    useSession.getState().status === 'signedIn'
      ? router.push(CHECKOUT_PATH)
      : router.push({ pathname: '/sign-in', params: { redirect: CHECKOUT_PATH } });

  const goCheckout = () => {
    if (changedPrices.length) {
      // Spec §17: fiyat değişikliği açıkça gösterilir ve onay alınır.
      Alert.alert(
        t('checkout.priceChangedTitle'),
        t('checkout.priceChangedBody', { total: formatMoney(totals.grandTotal) }),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('checkout.priceChangedConfirm'),
            onPress: () => {
              acceptPrices(
                Object.fromEntries(
                  changedPrices.map((l) => [
                    l.variantId,
                    quoteByVariant.get(l.variantId)!.unit_price_kurus!,
                  ]),
                ),
              );
              openCheckout();
            },
          },
        ],
      );
      return;
    }
    openCheckout();
  };

  if (!lines.length) {
    return (
      <Screen padded={false} edges={['left', 'right', 'bottom']}>
        <Stack.Screen options={{ title: t('cart.title') }} />
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            paddingBottom: theme.space[8],
            gap: theme.space[6],
          }}
        >
          <StateView
            kind="empty"
            icon={ShoppingBag}
            title={t('cart.emptyTitle')}
            body={t('cart.emptyBody')}
            actionLabel={t('cart.emptyCta')}
            onAction={() =>
              router.push({ pathname: '/collection/[slug]', params: { slug: 'ilk-gunler' } })
            }
          />
          <ProductRail
            title={t('product.recentlyViewed')}
            cards={recent.data}
            loading={recent.isPending && viewed.length > 0}
          />
        </ScrollView>
      </Screen>
    );
  }

  return (
    <Screen padded={false} edges={['left', 'right']}>
      <Stack.Screen options={{ title: t('cart.title') }} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: theme.gutter,
          paddingBottom: theme.space[16] * 2 + insets.bottom,
        }}
      >
        {pendingOrder ? (
          <View
            accessibilityRole="alert"
            style={{
              marginTop: theme.space[4],
              gap: theme.space[2],
              padding: theme.space[4],
              borderRadius: theme.radius.card,
              backgroundColor: theme.colors.warningBg,
            }}
          >
            <Text variant="bodyStrong" color="warning">
              {t('cart.pendingTitle')}
            </Text>
            <Text variant="caption">
              {t('cart.pendingBody', { orderNo: pendingOrder.orderNo })}
            </Text>
            <View style={{ flexDirection: 'row', gap: theme.space[2] }}>
              <Button
                label={t('cart.pendingRetry')}
                size="sm"
                onPress={() => router.push('/payment')}
              />
              <Button
                label={t('cart.pendingDismiss')}
                size="sm"
                variant="ghost"
                onPress={() => setPendingOrder(null)}
              />
            </View>
          </View>
        ) : null}

        <Text variant="caption" color="textSecondary" style={{ marginTop: theme.space[4] }}>
          {t('cart.count', { count: lines.reduce((n, l) => n + l.qty, 0) })}
        </Text>

        {lines.map((l) => (
          <LineRow key={l.variantId} line={l} quote={quoteByVariant.get(l.variantId)} />
        ))}

        {problems.length ? (
          <View style={{ marginTop: theme.space[4] }}>
            <Button
              label={t('cart.fixStock')}
              variant="secondary"
              icon={AlertTriangle}
              fullWidth
              onPress={fixStock}
            />
          </View>
        ) : null}

        {/* Kupon (spec §5.7) */}
        <View style={{ gap: theme.space[2], marginTop: theme.space[6] }}>
          {couponOk ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Badge label={t('cart.couponApplied', { code: coupon!.code })} tone="success" />
              <Button
                label={t('cart.couponRemove')}
                variant="ghost"
                size="sm"
                onPress={() => {
                  setCoupon(null);
                  setCouponInput('');
                }}
              />
            </View>
          ) : (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: theme.space[2] }}>
                <View style={{ flex: 1 }}>
                  <Input
                    label={t('cart.coupon')}
                    value={couponInput}
                    onChangeText={setCouponInput}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    maxLength={30}
                    error={
                      coupon && !coupon.valid && coupon.reason
                        ? t(`cart.couponReasons.${coupon.reason as 'not_found'}`, {
                            min: formatMoney(coupon.value ?? 0),
                          })
                        : undefined
                    }
                  />
                </View>
                <Button
                  label={t('cart.couponApply')}
                  variant="secondary"
                  disabled={!couponInput.trim() || !online}
                  loading={quote.isFetching && !!couponInput && couponCode === couponInput.trim()}
                  onPress={() => setCoupon(couponInput.trim())}
                />
              </View>
              <Text variant="caption" color="textTertiary">
                {t('cart.couponDemoHint')}
              </Text>
            </>
          )}
        </View>

        {/* Özet */}
        <View
          style={{
            marginTop: theme.space[6],
            padding: theme.space[4],
            borderRadius: theme.radius.card,
            backgroundColor: theme.colors.surface,
            gap: theme.space[2],
          }}
        >
          {quote.isPending && online ? (
            <Skeleton height={theme.space[16]} />
          ) : (
            <>
              <ProgressBar
                value={progress.ratio}
                label={
                  progress.unlocked
                    ? t('cart.freeShippingUnlocked')
                    : t('cart.freeShippingRemaining', { amount: formatMoney(progress.remaining) })
                }
              />
              <Text variant="caption" color={progress.unlocked ? 'success' : 'textSecondary'}>
                {progress.unlocked
                  ? t('cart.freeShippingUnlocked')
                  : t('cart.freeShippingRemaining', { amount: formatMoney(progress.remaining) })}
              </Text>
              <SummaryRow label={t('cart.subtotal')} value={formatMoney(totals.subtotal)} />
              {totals.discount ? (
                <SummaryRow
                  label={t('cart.discount')}
                  value={`−${formatMoney(totals.discount)}`}
                  tone="success"
                />
              ) : null}
              <SummaryRow
                label={t('cart.shipping')}
                value={totals.shipping ? formatMoney(totals.shipping) : t('cart.shippingFree')}
              />
              <SummaryRow label={t('cart.total')} value={formatMoney(totals.grandTotal)} strong />
              {quote.isError || !online ? (
                <Text variant="caption" color="warning">
                  {online ? t('cart.quoteFailed') : t('cart.offlineCheckout')}
                </Text>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>

      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: theme.gutter,
          paddingTop: theme.space[3],
          paddingBottom: insets.bottom + theme.space[3],
          backgroundColor: theme.colors.background,
          borderTopWidth: theme.borderWidth.hairline,
          borderTopColor: theme.colors.border,
        }}
      >
        <Button
          label={
            online
              ? `${t('cart.checkout')} · ${formatMoney(totals.grandTotal)}`
              : t('cart.offlineCheckout')
          }
          size="lg"
          fullWidth
          disabled={!online || !quote.data || problems.length > 0}
          onPress={goCheckout}
        />
      </View>
    </Screen>
  );
}
