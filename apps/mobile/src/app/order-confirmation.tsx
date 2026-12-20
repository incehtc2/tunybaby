import { formatMoney } from '@tuny/domain';
import { useQuery } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Check } from '@/components/ui/icons';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, ScrollView, View } from 'react-native';
import { BottomSheet, Button, Screen, Skeleton, StateView, Text } from '@/components/ui';
import { useUserId } from '@/features/auth/session';
import { getOrderSummary } from '@/features/cart/api';
import { notificationPermissionStatus, requestPushPermission } from '@/features/notifications/api';
import { usePreferences } from '@/lib/preferences';
import { useReducedMotion } from '@/theme/motion';
import { useTheme } from '@/theme/theme';

const fmt = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })
    : '';

/**
 * Sipariş onayı (spec §5.8): sipariş numarası, tahmini teslim, "Siparişi takip et" ve
 * "Alışverişe devam et". Konfeti yerine sade, marka tonuna uygun onay animasyonu.
 */
export default function OrderConfirmationScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const { orderId, token } = useLocalSearchParams<{ orderId: string; token?: string }>();
  const summary = useQuery({
    queryKey: ['order', 'summary', orderId],
    queryFn: () => getOrderSummary(orderId, token || null),
  });
  const [scale] = useState(() => new Animated.Value(reduced ? 1 : 0.6));
  const [opacity] = useState(() => new Animated.Value(reduced ? 1 : 0));

  useEffect(() => {
    if (reduced) return;
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, friction: 7, tension: 60, useNativeDriver: true }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: theme.motion.duration.slow,
        useNativeDriver: true,
      }),
    ]).start();
  }, [reduced, scale, opacity, theme.motion.duration.slow]);

  const s = summary.data;

  // Spec §10: bildirim izni değer önerisi anında değil, ilk siparişten sonra açıklayıcı ekranla istenir.
  const uid = useUserId();
  const pushAsked = usePreferences((p) => p.pushAsked);
  const markPushAsked = usePreferences((p) => p.markPushAsked);
  const [askPush, setAskPush] = useState(false);
  useEffect(() => {
    if (pushAsked || !summary.isSuccess) return;
    let cancelled = false;
    void notificationPermissionStatus().then((st) => {
      if (cancelled) return;
      if (st === 'undetermined') setAskPush(true);
      else markPushAsked();
    });
    return () => {
      cancelled = true;
    };
  }, [pushAsked, summary.isSuccess, markPushAsked]);

  const closePush = () => {
    markPushAsked();
    setAskPush(false);
  };

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          gap: theme.space[6],
          paddingVertical: theme.space[8],
        }}
      >
        {summary.isError ? (
          <StateView kind="error" onAction={() => void summary.refetch()} />
        ) : (
          <>
            <View style={{ alignItems: 'center', gap: theme.space[4] }}>
              <Animated.View
                style={{
                  transform: [{ scale }],
                  opacity,
                  width: theme.space[16] + theme.space[4],
                  height: theme.space[16] + theme.space[4],
                  borderRadius: theme.radius.pill,
                  backgroundColor: theme.colors.primarySubtle,
                  borderWidth: theme.borderWidth.focus,
                  borderColor: theme.colors.accent,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Check
                  size={theme.iconSize.xl}
                  color={theme.colors.primaryStrong}
                  strokeWidth={theme.iconStroke + 0.5}
                />
              </Animated.View>
              <Text variant="title" align="center" accessibilityLiveRegion="polite">
                {t('confirmation.title')}
              </Text>
              <Text color="textSecondary" align="center">
                {t('confirmation.body')}
              </Text>
            </View>

            <View
              style={{
                padding: theme.space[5],
                borderRadius: theme.radius.card,
                backgroundColor: theme.colors.surface,
                gap: theme.space[3],
              }}
            >
              {summary.isPending ? (
                <Skeleton height={theme.space[16]} />
              ) : s ? (
                <>
                  <View accessible>
                    <Text variant="caption" color="textSecondary">
                      {t('confirmation.orderNo')}
                    </Text>
                    <Text variant="heading" tabular selectable>
                      {s.order_no}
                    </Text>
                  </View>
                  <View accessible>
                    <Text variant="caption" color="textSecondary">
                      {t('confirmation.eta')}
                    </Text>
                    <Text variant="bodyStrong">
                      {t('confirmation.etaRange', {
                        from: fmt(s.estimated_from),
                        to: fmt(s.estimated_to),
                      })}
                    </Text>
                  </View>
                  <View accessible>
                    <Text variant="caption" color="textSecondary">
                      {t('confirmation.total')}
                    </Text>
                    <Text variant="bodyStrong" tabular>
                      {formatMoney(s.grand_total)}
                    </Text>
                  </View>
                  <Text variant="caption" color="textTertiary">
                    {t('confirmation.emailHint')}
                  </Text>
                </>
              ) : null}
            </View>

            <View style={{ gap: theme.space[3] }}>
              <Button
                label={t('confirmation.track')}
                variant="secondary"
                fullWidth
                onPress={() =>
                  router.replace({
                    pathname: '/orders/[id]',
                    params: { id: orderId, token: token ?? '' },
                  })
                }
              />
              <Button
                label={t('confirmation.continue')}
                fullWidth
                onPress={() => router.dismissTo('/')}
              />
            </View>
          </>
        )}
      </ScrollView>
      <BottomSheet
        visible={askPush}
        onClose={closePush}
        title={t('notifications.permissionTitle')}
        scroll={false}
      >
        <Text color="textSecondary">{t('notifications.permissionBody')}</Text>
        <Button
          label={t('notifications.permissionAllow')}
          fullWidth
          onPress={() => {
            void requestPushPermission(uid).finally(closePush);
          }}
        />
        <Button
          label={t('notifications.permissionLater')}
          variant="ghost"
          fullWidth
          onPress={closePush}
        />
      </BottomSheet>
    </Screen>
  );
}
