import { passwordStrength, signUpSchema } from '@tuny/domain';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Checkbox, Input, Screen, StateView, Text } from '@/components/ui';
import { signUpWithEmail } from '@/features/auth/api';
import type { AuthErrorKey } from '@/features/auth/errors';
import { safeRedirect } from '@/features/auth/redirect';
import { useZodForm } from '@/features/auth/use-zod-form';
import { useTheme } from '@/theme/theme';
import { MailCheck } from '@/components/ui/icons';

/**
 * Kayıt (spec §5.1): ad, e-posta, şifre (güç göstergesi), KVKK onayı (zorunlu),
 * ticari elektronik ileti onayı (isteğe bağlı, ayrı kutu, varsayılan kapalı).
 */
export default function SignUpScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  // Ödeme adımından gelindiyse e-posta doğrulamasından sonra girişte oraya dönülür.
  const redirect = safeRedirect(useLocalSearchParams<{ redirect?: string }>().redirect);
  const [serverError, setServerError] = useState<AuthErrorKey | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);
  const form = useZodForm(signUpSchema, {
    fullName: '',
    email: '',
    password: '',
    kvkkAccepted: false as unknown as true,
    marketingConsent: false,
  });
  const password = form.watch('password') ?? '';
  const strength = passwordStrength(password);
  const levels = t('auth.strength', { returnObjects: true }) as readonly string[];

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    const res = await signUpWithEmail(values);
    if (!res.ok) return setServerError(res.error);
    if (res.data.needsEmailConfirmation) setCheckEmail(true);
  });

  if (checkEmail) {
    return (
      <Screen>
        <StateView
          kind="empty"
          icon={MailCheck}
          title={t('auth.signUpCheckEmail')}
          actionLabel={t('auth.signIn')}
          onAction={() =>
            router.replace(redirect ? { pathname: '/sign-in', params: { redirect } } : '/sign-in')
          }
        />
      </Screen>
    );
  }

  return (
    <Screen scroll keyboard edges={['bottom', 'left', 'right']}>
      <Text variant="title">{t('auth.signUp')}</Text>
      <View style={{ gap: theme.space[4] }}>
        <Controller
          control={form.control}
          name="fullName"
          render={({ field }) => (
            <Input
              label={t('auth.fullName')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={form.errorText('fullName')}
              autoComplete="name"
              textContentType="name"
            />
          )}
        />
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
              textContentType="emailAddress"
            />
          )}
        />
        <Controller
          control={form.control}
          name="password"
          render={({ field }) => (
            <Input
              label={t('auth.password')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={form.errorText('password')}
              helper={t('auth.passwordHint')}
              secureToggle
              autoComplete="new-password"
              textContentType="newPassword"
            />
          )}
        />
        {password.length > 0 ? (
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={t('auth.passwordStrength', { level: levels[strength] ?? '' })}
            accessibilityValue={{ min: 0, max: 4, now: strength }}
            style={{ gap: theme.space[2] }}
          >
            <View style={{ flexDirection: 'row', gap: theme.space[1] }}>
              {[1, 2, 3, 4].map((i) => (
                <View
                  key={i}
                  style={{
                    flex: 1,
                    height: theme.control.progressHeight,
                    borderRadius: theme.radius.pill,
                    backgroundColor:
                      strength >= i
                        ? strength <= 1
                          ? theme.colors.error
                          : strength === 2
                            ? theme.colors.warning
                            : theme.colors.success
                        : theme.colors.border,
                  }}
                />
              ))}
            </View>
            <Text variant="caption" color="textSecondary">
              {t('auth.passwordStrength', { level: levels[strength] ?? '' })}
            </Text>
          </View>
        ) : null}

        <Controller
          control={form.control}
          name="kvkkAccepted"
          render={({ field }) => (
            <Checkbox
              checked={field.value === true}
              onChange={field.onChange}
              label={t('auth.kvkkConsent')}
              error={form.errorText('kvkkAccepted')}
            >
              {/* TODO(spec): KVKK taslak metni sayfası (§1.2) Faz 4'te Ayarlar > Yasal sayfalar ile eklenecek. */}
            </Checkbox>
          )}
        />
        <Controller
          control={form.control}
          name="marketingConsent"
          render={({ field }) => (
            <Checkbox
              checked={!!field.value}
              onChange={field.onChange}
              label={t('auth.marketingConsent')}
            />
          )}
        />
        {serverError ? (
          <Text variant="caption" color="error" accessibilityRole="alert">
            {t(serverError)}
          </Text>
        ) : null}
        <Button
          label={t('auth.signUp')}
          size="lg"
          fullWidth
          loading={form.formState.isSubmitting}
          onPress={() => void onSubmit()}
        />
      </View>
    </Screen>
  );
}
