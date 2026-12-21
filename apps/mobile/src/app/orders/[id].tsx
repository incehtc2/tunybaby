import {
  buildTimeline,
  formatMoney,
  orderBadge,
  RETURN_STEPS,
  returnEligibility,
  SHIPMENT_STEPS,
} from '@tuny/domain';
import * as Linking from 'expo-linking';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ExternalLink, FileText, PackageSearch, RotateCcw, Star } from '@/components/ui/icons';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { ImagePlaceholder } from '@/components/product/ImagePlaceholder';
import { Badge, Button, Screen, Skeleton, StateView, Text, Timeline, toast } from '@/components/ui';
import { useUserId } from '@/features/auth/session';
import { isPhotoUrl } from '@/features/catalog/media';
import { useOrderDetail } from '@/features/orders/api';
import { ORDER_BADGE_TONE } from '@/features/orders/badges';
import { shareInvoice } from '@/features/orders/invoice';
import { useIsOnline } from '@/lib/network';
import { useTheme } from '@/theme/theme';

const fmtTime = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('tr-TR', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;
const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) : '';

function Card({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View
      style={{
        padding: theme.space[4],
        borderRadius: theme.radius.card,
        backgroundColor: theme.colors.surface,
        gap: theme.space[3],
      }}
    >
      <Text variant="subheading">{title}</Text>
      {children}
    </View>
  );
}

/** Sipariş detayı ve kargo takibi (spec §5.9), iade uygunluğu ve takibi (spec §5.10). */
export default function OrderDetailScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const online = useIsOnline();
  const uid = useUserId();
  const { id, token } = useLocalSearchParams<{ id: string; token?: string }>();
  const accessToken = token || null;
  const q = useOrderDetail(id, accessToken);
  const o = q.data;
  const [invoiceBusy, setInvoiceBusy] = useState(false);

  if (q.isPending) {
    return (
      <Screen scroll edges={['left', 'right', 'bottom']}>
        <Skeleton height={theme.space[16]} radius="card" />
        <Skeleton height={theme.space[16] * 2} radius="card" />
        <Skeleton height={theme.space[16] * 2} radius="card" />
      </Screen>
    );
  }
  if (q.isError)
    return (
      <Screen>
        <StateView kind={online ? 'error' : 'offline'} onAction={() => void q.refetch()} />
      </Screen>
    );
  if (!o)
    return (
      <Screen>
        <StateView kind="empty" icon={PackageSearch} title={t('orders.notFound')} />
      </Screen>
    );

  const badge = orderBadge(o.status);
  const shipTimeline = buildTimeline(SHIPMENT_STEPS, o.shipment?.events ?? []);
  const returnableQty = o.items.reduce((n, i) => n + i.qty - i.returned_qty, 0);
  const openReturn = o.returns.some((r) => !['refunded', 'rejected'].includes(r.status));
  const eligibility = returnEligibility({
    status: o.status,
    deliveredAt: o.shipment?.delivered_at ?? null,
    hasOpenReturn: openReturn,
    returnableQty,
    windowDays: o.return_window_days,
  });
  const stepLabels = {
    done: t('orders.stepState.done'),
    current: t('orders.stepState.current'),
    upcoming: t('orders.stepState.upcoming'),
  };
  const delivered = ['delivered', 'return_in_progress', 'returned'].includes(o.status);

  const openInvoice = async () => {
    setInvoiceBusy(true);
    try {
      await shareInvoice(o, t);
    } catch {
      toast(t('orders.invoiceFailed'));
    } finally {
      setInvoiceBusy(false);
    }
  };

  return (
    <Screen padded={false} edges={['left', 'right']}>
      <Stack.Screen options={{ title: t('orders.detailTitle', { orderNo: o.order_no }) }} />
      <ScrollView
        contentContainerStyle={{
          padding: theme.gutter,
          gap: theme.space[4],
          paddingBottom: theme.space[12],
        }}
        refreshControl={
          <RefreshControl
            refreshing={q.isRefetching}
            onRefresh={() => void q.refetch()}
            tintColor={theme.colors.primaryStrong}
            colors={[theme.colors.primaryStrong]}
          />
        }
      >
        <View
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Text variant="caption" color="textSecondary">
            {new Date(o.created_at).toLocaleDateString('tr-TR', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </Text>
          <Badge label={t(`orders.badges.${badge}`)} tone={ORDER_BADGE_TONE[badge]} />
        </View>

        {/* Kargo takibi */}
        {o.shipment ? (
          <Card title={t('orders.tracking')}>
            <Text variant="caption" color="textSecondary">
              {o.shipment.tracking_no
                ? t('orders.trackingNo', {
                    carrier: o.shipment.carrier,
                    no: o.shipment.tracking_no,
                  })
                : t('orders.trackingPending')}
            </Text>
            <Timeline
              stateLabels={stepLabels}
              items={shipTimeline.map((s) => ({
                key: s.status,
                label: t(`orders.steps.${s.status}`),
                state: s.state,
                time: fmtTime(s.at),
              }))}
            />
            {o.shipment.tracking_no ? (
              <Button
                label={t('orders.openCarrier')}
                icon={ExternalLink}
                variant="ghost"
                size="sm"
                // TODO(spec): Gerçek kargo firmasının takip URL'si (§5.9). Demo: firmanın genel sayfası.
                onPress={() =>
                  void Linking.openURL(
                    'https://www.yurticikargo.com/tr/online-servisler/gonderi-sorgula',
                  )
                }
              />
            ) : null}
            {!delivered ? (
              <Text variant="caption" color="textTertiary">
                {t('orders.demoTrackingHint')}
              </Text>
            ) : null}
          </Card>
        ) : null}

        {/* Ürünler */}
        <Card title={t('orders.items')}>
          {o.items.map((i) => (
            <View key={i.id} style={{ flexDirection: 'row', gap: theme.space[3] }}>
              <View
                style={{
                  width: theme.space[16],
                  aspectRatio: theme.layout.productImageAspect,
                  borderRadius: theme.radius.sm,
                  overflow: 'hidden',
                  backgroundColor: theme.colors.imageBackdrop,
                }}
              >
                {isPhotoUrl(i.image_url) ? (
                  // Kalemin erişilebilir adı ürün adından gelir; küçük görsel dekoratiftir.
                  <Image
                    source={{ uri: i.image_url }}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                    accessibilityIgnoresInvertColors
                    style={{ flex: 1 }}
                  />
                ) : (
                  <ImagePlaceholder compact />
                )}
              </View>
              <View style={{ flex: 1, gap: theme.space[1] }}>
                <Text
                  variant="bodyStrong"
                  onPress={
                    i.product_slug ? () => router.push(`/product/${i.product_slug}`) : undefined
                  }
                >
                  {i.name}
                </Text>
                <Text variant="caption" color="textSecondary">
                  {t('cart.lineMeta', { color: i.color, size: t(`size.${i.size}` as 'size.0-3m') })}
                </Text>
                <Text variant="caption" tabular>
                  {t('orders.qtyPrice', { qty: i.qty, price: formatMoney(i.unit_price * i.qty) })}
                </Text>
                {i.returned_qty ? (
                  <Badge label={t('orders.returned', { count: i.returned_qty })} tone="muted" />
                ) : null}
                {delivered && uid && i.product_slug ? (
                  i.reviewed ? (
                    <Text variant="caption" color="success">
                      {t('orders.reviewed')}
                    </Text>
                  ) : (
                    <Button
                      label={t('orders.review')}
                      icon={Star}
                      variant="ghost"
                      size="sm"
                      onPress={() =>
                        router.push({
                          pathname: '/review/[slug]',
                          params: { slug: i.product_slug!, size: i.size },
                        })
                      }
                    />
                  )
                ) : null}
              </View>
            </View>
          ))}
        </Card>

        {/* İade */}
        {o.payment_status !== 'pending' ? (
          <Card title={t('orders.returnRequest')}>
            {eligibility.eligible ? (
              <>
                <Text variant="caption" color="textSecondary">
                  {t('orders.returnDaysLeft', { days: eligibility.daysLeft })}
                </Text>
                <Button
                  label={t('orders.returnRequest')}
                  icon={RotateCcw}
                  variant="secondary"
                  fullWidth
                  onPress={() =>
                    router.push({
                      pathname: '/orders/[id]/return',
                      params: { id: o.order_id, token: accessToken ?? '' },
                    })
                  }
                />
              </>
            ) : (
              // Spec §5.10: süre dolmuşsa buton gizlenir ve neden açıklanır.
              <Text variant="caption" color="textSecondary">
                {t(`orders.returnIneligible.${eligibility.reason}`)}
              </Text>
            )}
            {o.returns.map((r) => (
              <View
                key={r.id}
                style={{
                  gap: theme.space[2],
                  paddingTop: theme.space[3],
                  borderTopWidth: theme.borderWidth.hairline,
                  borderTopColor: theme.colors.border,
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <View>
                    <Text variant="caption" color="textSecondary">
                      {t('orders.returnCode')}
                    </Text>
                    <Text variant="bodyStrong" selectable>
                      {r.return_code}
                    </Text>
                  </View>
                  {r.refund ? (
                    <Text variant="caption" tabular>
                      {t('orders.returnRefund', { amount: formatMoney(r.refund) })}
                    </Text>
                  ) : null}
                </View>
                <Timeline
                  stateLabels={stepLabels}
                  items={buildTimeline(RETURN_STEPS, r.events).map((s) => ({
                    key: s.status,
                    label: t(`orders.returnSteps.${s.status}`),
                    state: s.state,
                    time: fmtTime(s.at),
                  }))}
                />
                <Text variant="caption" color="textSecondary">
                  {t('orders.returnRefundInfo')}
                </Text>
              </View>
            ))}
          </Card>
        ) : null}

        {/* Adres */}
        <Card title={t('orders.address')}>
          <Text variant="bodyStrong">{o.address.full_name}</Text>
          <Text variant="caption" color="textSecondary">
            {`${o.address.address_line}\n${o.address.district} / ${o.address.city}\n${o.address.phone}`}
          </Text>
          {o.estimated_from && !delivered ? (
            <Text variant="caption">{`${t('confirmation.eta')}: ${t('confirmation.etaRange', { from: fmtDate(o.estimated_from), to: fmtDate(o.estimated_to) })}`}</Text>
          ) : null}
        </Card>

        {/* Ödeme özeti + fatura */}
        <Card title={t('orders.payment')}>
          <Text variant="caption">
            {[
              o.card_last4 ? t('orders.paymentCard', { last4: o.card_last4 }) : null,
              o.installments > 1
                ? t('orders.paymentInstallments', { count: o.installments })
                : t('orders.paymentSingle'),
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          <View style={{ gap: theme.space[1] }}>
            <Text
              variant="caption"
              color="textSecondary"
            >{`${t('cart.subtotal')}: ${formatMoney(o.subtotal)}`}</Text>
            {o.discount ? (
              <Text
                variant="caption"
                color="success"
              >{`${t('cart.discount')}: −${formatMoney(o.discount)}${o.coupon_code ? ` (${o.coupon_code})` : ''}`}</Text>
            ) : null}
            <Text variant="caption" color="textSecondary">
              {`${t('cart.shipping')}: ${o.shipping ? formatMoney(o.shipping) : t('cart.shippingFree')}`}
            </Text>
            <Text
              variant="bodyStrong"
              tabular
            >{`${t('cart.total')}: ${formatMoney(o.grand_total)}`}</Text>
          </View>
          <Button
            label={t('orders.invoice')}
            icon={FileText}
            variant="secondary"
            loading={invoiceBusy}
            onPress={() => void openInvoice()}
          />
        </Card>
      </ScrollView>
    </Screen>
  );
}
