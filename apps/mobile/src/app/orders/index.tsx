import { formatMoney, orderBadge, type OrderStatus } from '@tuny/domain';
import { FlashList } from '@shopify/flash-list';
import { router, Stack } from 'expo-router';
import { Package } from '@/components/ui/icons';
import { useTranslation } from 'react-i18next';
import { Pressable, RefreshControl, View } from 'react-native';
import { Badge, Button, Screen, Skeleton, StateView, Text } from '@/components/ui';
import { useUserId } from '@/features/auth/session';
import { useMyOrders } from '@/features/orders/api';
import { ORDER_BADGE_TONE } from '@/features/orders/badges';
import { useIsOnline } from '@/lib/network';
import { useTheme } from '@/theme/theme';

/** Siparişlerim (spec §5.9): no, tarih, durum rozeti, ürünler. Misafir için sipariş sorgulama. */
export default function OrdersScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const online = useIsOnline();
  const uid = useUserId();
  const q = useMyOrders(!!uid);

  if (!uid) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <Stack.Screen options={{ title: t('orders.title') }} />
        <StateView
          kind="empty"
          icon={Package}
          title={t('orders.lookupTitle')}
          body={t('orders.lookupBody')}
          actionLabel={t('orders.lookupSubmit')}
          onAction={() => router.push('/orders/lookup')}
        />
      </Screen>
    );
  }

  let body = null;
  if (q.isPending) {
    body = (
      <View style={{ gap: theme.space[3] }}>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} height={theme.space[16] + theme.space[4]} radius="card" />
        ))}
      </View>
    );
  } else if (q.isError && !q.data) {
    body = <StateView kind={online ? 'error' : 'offline'} onAction={() => void q.refetch()} />;
  } else if (!q.data?.length) {
    body = (
      <StateView
        kind="empty"
        icon={Package}
        title={t('orders.emptyTitle')}
        body={t('orders.emptyBody')}
        actionLabel={t('cart.emptyCta')}
        onAction={() => router.push('/')}
      />
    );
  }

  return (
    <Screen padded={false} edges={['left', 'right']}>
      <Stack.Screen options={{ title: t('orders.title') }} />
      <FlashList
        data={body ? [] : q.data}
        keyExtractor={(o) => o.id}
        ListHeaderComponent={body ? <View style={{ padding: theme.gutter }}>{body}</View> : null}
        contentContainerStyle={{ padding: theme.gutter }}
        ItemSeparatorComponent={() => <View style={{ height: theme.space[3] }} />}
        refreshControl={
          <RefreshControl
            refreshing={q.isRefetching}
            onRefresh={() => void q.refetch()}
            tintColor={theme.colors.primaryStrong}
            colors={[theme.colors.primaryStrong]}
          />
        }
        renderItem={({ item }) => {
          const badge = orderBadge(item.status as OrderStatus);
          const names = item.items.map((i) => i.name);
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={[
                t('orders.detailTitle', { orderNo: item.orderNo }),
                t(`orders.badges.${badge}`),
                formatMoney(item.grandTotal),
              ].join(', ')}
              onPress={() => router.push({ pathname: '/orders/[id]', params: { id: item.id } })}
              style={({ pressed }) => ({
                padding: theme.space[4],
                borderRadius: theme.radius.card,
                backgroundColor: theme.colors.surface,
                gap: theme.space[2],
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Text variant="bodyStrong" tabular>
                  {item.orderNo}
                </Text>
                <Badge label={t(`orders.badges.${badge}`)} tone={ORDER_BADGE_TONE[badge]} />
              </View>
              <Text variant="caption" color="textSecondary">
                {t('orders.placedOn', {
                  date: new Date(item.createdAt).toLocaleDateString('tr-TR', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  }),
                  total: formatMoney(item.grandTotal),
                })}
              </Text>
              <Text variant="caption" numberOfLines={1}>
                {names.slice(0, 2).join(', ')}
                {names.length > 2 ? ` ${t('orders.itemsMore', { count: names.length - 2 })}` : ''}
              </Text>
            </Pressable>
          );
        }}
        ListFooterComponent={
          <View style={{ paddingTop: theme.space[6] }}>
            <Button
              label={t('accountMenu.lookup')}
              variant="ghost"
              onPress={() => router.push('/orders/lookup')}
            />
          </View>
        }
      />
    </Screen>
  );
}
