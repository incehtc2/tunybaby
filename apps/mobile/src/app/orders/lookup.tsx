import { emailSchema } from '@tuny/domain';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Input, Screen, Text } from '@/components/ui';
import { lookupGuestOrder } from '@/features/orders/api';
import { useTheme } from '@/theme/theme';

/** Misafir sipariş sorgusu: sipariş no + e-posta. Hesabın var olup olmadığı açıklanmaz. */
export default function OrderLookupScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const [orderNo, setOrderNo] = useState('');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<{ orderNo?: string; email?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const e = emailSchema.safeParse(email);
    const next = {
      orderNo: /^TB\d{4,}$/i.test(orderNo.trim()) ? undefined : t('validation.orderNo'),
      email: e.success ? undefined : t('validation.email'),
    };
    setErrors(next);
    if (next.orderNo || next.email || !e.success) return;
    setBusy(true);
    try {
      const r = await lookupGuestOrder(orderNo.trim(), e.data);
      if (!r) return setErrors({ form: t('orders.lookupNotFound') });
      router.replace({ pathname: '/orders/[id]', params: { id: r.orderId, token: r.token } });
    } catch {
      setErrors({ form: t('state.errorBody') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll keyboard edges={['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title: t('orders.lookupTitle') }} />
      <Text color="textSecondary">{t('orders.lookupBody')}</Text>
      <View style={{ gap: theme.space[4] }}>
        <Input
          label={t('orders.lookupOrderNo')}
          value={orderNo}
          onChangeText={setOrderNo}
          autoCapitalize="characters"
          placeholder="TB100001"
          error={errors.orderNo}
        />
        <Input
          label={t('orders.lookupEmail')}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          error={errors.email}
        />
        {errors.form ? (
          <Text variant="caption" color="error" accessibilityRole="alert">
            {errors.form}
          </Text>
        ) : null}
        <Button
          label={t('orders.lookupSubmit')}
          fullWidth
          loading={busy}
          onPress={() => void submit()}
        />
      </View>
    </Screen>
  );
}
