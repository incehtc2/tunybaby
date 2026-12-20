import { cardSchema, formatCardNumber, formatExpiry, formatMoney, TEST_CARDS } from '@tuny/domain';
import * as Haptics from 'expo-haptics';
import { Redirect, router, Stack } from 'expo-router';
import { Lock, ShieldCheck } from '@/components/ui/icons';
import { useState } from 'react';
import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { Badge, Button, Input, Screen, Text } from '@/components/ui';
import { useZodForm } from '@/features/auth/use-zod-form';
import { simulatePayment, type PaymentFailure } from '@/features/cart/api';
import { useCart } from '@/features/cart/store';
import { useIsOnline } from '@/lib/network';
import { useTheme } from '@/theme/theme';

/**
 * DEMO ödeme sağlayıcısı sayfası (spec §1.2, §5.8). iyzico hosted ödeme sayfasının yerini tutar.
 *  - Yalnızca test kartları kabul edilir; gerçek kart numarası sunucuda reddedilir.
 *  - Kart bilgileri yalnızca bu ekranın belleğinde tutulur; saklanmaz, loglanmaz (spec §9).
 *  - Başarısız ödemede neden gösterilir, sepet korunur, tekrar denenebilir (spec §5.8, §17).
 */
export default function PaymentScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const online = useIsOnline();
  const pending = useCart((s) => s.pendingOrder);
  const clearAfterOrder = useCart((s) => s.clearAfterOrder);
  const [failure, setFailure] = useState<PaymentFailure | null>(null);
  const form = useZodForm(cardSchema, { holder: '', number: '', expiry: '', cvc: '' });

  if (!pending) return <Redirect href="/cart" />;

  const pay = form.handleSubmit(async (card) => {
    setFailure(null);
    const r = await simulatePayment(
      pending.orderId,
      card.number,
      pending.accessToken,
      pending.installments,
    );
    // Kart verisi formdan hemen temizlenir.
    form.reset({ holder: '', number: '', expiry: '', cvc: '' });
    if (r.status === 'paid') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const { orderId, accessToken } = pending;
      clearAfterOrder();
      router.replace({
        pathname: '/order-confirmation',
        params: { orderId, token: accessToken ?? '' },
      });
    } else {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setFailure(r.reason);
    }
  });

  const fill = (num: string) => {
    form.setValue('holder', 'Demo Kullanıcı');
    form.setValue('number', formatCardNumber(num));
    form.setValue('expiry', '12/30');
    form.setValue('cvc', '123');
  };

  return (
    <Screen padded={false} edges={['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title: t('payment.title') }} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: theme.gutter, gap: theme.space[5] }}
      >
        <View style={{ gap: theme.space[2] }}>
          <Badge label={t('payment.providerBadge')} tone="brand" />
          <Text variant="caption" color="textSecondary">
            {t('payment.providerNote')}
          </Text>
        </View>

        <View
          style={{
            padding: theme.space[4],
            borderRadius: theme.radius.card,
            backgroundColor: theme.colors.surface,
            gap: theme.space[1],
          }}
        >
          <Text variant="caption" color="textSecondary">
            {t('payment.amount')}
          </Text>
          <Text variant="title" tabular>
            {formatMoney(pending.grandTotal)}
          </Text>
          <Text variant="caption" color="textSecondary">
            {t('payment.orderNo', { orderNo: pending.orderNo })}
            {pending.installments > 1
              ? ` · ${pending.installments} ${t('checkout.installments').toLocaleLowerCase('tr-TR')}`
              : ''}
          </Text>
        </View>

        {failure ? (
          <View
            accessibilityRole="alert"
            accessibilityLiveRegion="assertive"
            style={{
              padding: theme.space[4],
              borderRadius: theme.radius.card,
              backgroundColor: theme.colors.errorBg,
              gap: theme.space[2],
            }}
          >
            <Text variant="bodyStrong" color="error">
              {t('payment.failedTitle')}
            </Text>
            <Text variant="caption" color="error">
              {t(`payment.reasons.${failure}`)}
            </Text>
            <Text variant="caption">{t('payment.retryHint')}</Text>
          </View>
        ) : null}

        <View style={{ gap: theme.space[4] }}>
          <Controller
            control={form.control}
            name="holder"
            render={({ field }) => (
              <Input
                label={t('payment.holder')}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                autoComplete="name"
                error={form.errorText('holder')}
              />
            )}
          />
          <Controller
            control={form.control}
            name="number"
            render={({ field }) => (
              <Input
                label={t('payment.number')}
                value={field.value}
                onChangeText={(v) => field.onChange(formatCardNumber(v))}
                onBlur={field.onBlur}
                keyboardType="number-pad"
                autoComplete="off" // tarayıcı/sistem otomatik doldurma ile kart kaydı yapılmasın
                importantForAutofill="no"
                maxLength={23}
                error={form.errorText('number')}
              />
            )}
          />
          <View style={{ flexDirection: 'row', gap: theme.space[3] }}>
            <View style={{ flex: 1 }}>
              <Controller
                control={form.control}
                name="expiry"
                render={({ field }) => (
                  <Input
                    label={t('payment.expiry')}
                    value={field.value}
                    onChangeText={(v) => field.onChange(formatExpiry(v))}
                    onBlur={field.onBlur}
                    keyboardType="number-pad"
                    maxLength={5}
                    error={form.errorText('expiry')}
                  />
                )}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Controller
                control={form.control}
                name="cvc"
                render={({ field }) => (
                  <Input
                    label={t('payment.cvc')}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    keyboardType="number-pad"
                    secureTextEntry
                    maxLength={4}
                    error={form.errorText('cvc')}
                  />
                )}
              />
            </View>
          </View>
          <Button
            label={t('payment.pay', { amount: formatMoney(pending.grandTotal) })}
            icon={Lock}
            size="lg"
            fullWidth
            loading={form.formState.isSubmitting}
            disabled={!online}
            accessibilityHint={form.formState.isSubmitting ? t('payment.processing') : undefined}
            onPress={() => void pay()}
          />
        </View>

        {/* Test kartları (spec §1.2: test kartı numaraları ekranda gösterilir) */}
        <View style={{ gap: theme.space[2] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space[2] }}>
            <ShieldCheck
              size={theme.iconSize.md}
              color={theme.colors.primaryStrong}
              strokeWidth={theme.iconStroke}
            />
            <Text variant="subheading">{t('payment.testCards')}</Text>
          </View>
          {TEST_CARDS.map((c) => (
            <Pressable
              key={c.number}
              accessibilityRole="button"
              accessibilityLabel={t('payment.useCard', {
                number: formatCardNumber(c.number),
                outcome: t(`payment.outcomes.${c.outcome}`),
              })}
              onPress={() => fill(c.number)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                minHeight: theme.layout.minTouchTarget,
                paddingHorizontal: theme.space[3],
                borderRadius: theme.radius.sm,
                backgroundColor: pressed ? theme.colors.primarySubtle : theme.colors.surface,
              })}
            >
              <Text variant="caption" tabular>
                {formatCardNumber(c.number)}
              </Text>
              <Text variant="caption" color={c.outcome === 'success' ? 'success' : 'error'}>
                {t(`payment.outcomes.${c.outcome}`)}
              </Text>
            </Pressable>
          ))}
        </View>

        <Button
          label={t('payment.backToCart')}
          variant="ghost"
          onPress={() => router.replace('/cart')}
        />
      </ScrollView>
    </Screen>
  );
}
