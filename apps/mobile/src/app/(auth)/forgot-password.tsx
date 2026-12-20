import { forgotPasswordSchema } from '@tuny/domain';
import { useState } from 'react';
import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Input, Screen, Text } from '@/components/ui';
import { requestPasswordReset } from '@/features/auth/api';
import type { AuthErrorKey } from '@/features/auth/errors';
import { useZodForm } from '@/features/auth/use-zod-form';
import { useTheme } from '@/theme/theme';

/** Şifremi unuttum (spec §5.1): hesabın varlığı açıklanmaz; sonuç mesajı her durumda aynıdır. */
export default function ForgotPasswordScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<AuthErrorKey | null>(null);
  const form = useZodForm(forgotPasswordSchema, { email: '' });

  const onSubmit = form.handleSubmit(async ({ email }) => {
    setError(null);
    const res = await requestPasswordReset(email);
    if (res.ok) setSent(true);
    else setError(res.error);
  });

  return (
    <Screen scroll keyboard edges={['bottom', 'left', 'right']}>
      <View style={{ gap: theme.space[2] }}>
        <Text variant="title">{t('auth.resetTitle')}</Text>
        <Text color="textSecondary">{t('auth.resetBody')}</Text>
      </View>
      {sent ? (
        <Text accessibilityRole="alert" color="success">
          {t('auth.resetSent')}
        </Text>
      ) : (
        <View style={{ gap: theme.space[4] }}>
          <Controller
            control={form.control}
            name="email"
            render={({ field }) => (
              <Input
                label={t('auth.email')}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={form.errorText('email')}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
              />
            )}
          />
          {error ? (
            <Text variant="caption" color="error" accessibilityRole="alert">
              {t(error)}
            </Text>
          ) : null}
          <Button
            label={t('auth.resetSend')}
            fullWidth
            loading={form.formState.isSubmitting}
            onPress={() => void onSubmit()}
          />
        </View>
      )}
    </Screen>
  );
}
