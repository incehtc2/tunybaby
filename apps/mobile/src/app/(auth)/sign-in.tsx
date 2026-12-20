import { signInSchema } from '@tuny/domain';
import { Link, router } from 'expo-router';
import { Apple, Smartphone } from '@/components/ui/icons';
import { useState } from 'react';
import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Badge, Button, Input, Screen, Text } from '@/components/ui';
import { signInWithEmail, socialProvidersEnabled } from '@/features/auth/api';
import type { AuthErrorKey } from '@/features/auth/errors';
import { useSession } from '@/features/auth/session';
import { useZodForm } from '@/features/auth/use-zod-form';
import { useTheme } from '@/theme/theme';

/**
 * Giriş (spec §5.1): üstte Apple ve Google, altta e-posta/şifre,
 * "Misafir olarak devam et" belirgin ama ikincil.
 */
export default function SignInScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const continueAsGuest = useSession((s) => s.continueAsGuest);
  const [serverError, setServerError] = useState<AuthErrorKey | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const form = useZodForm(signInSchema, { email: '', password: '' });

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    const res = await signInWithEmail(values);
    if (!res.ok) setServerError(res.error);
    // Başarılı girişte oturum değişir, (auth) layout otomatik yönlendirir.
  });

  const socialNotice = () => setNotice(t('auth.socialUnavailable'));

  return (
    <Screen scroll keyboard edges={['top', 'bottom', 'left', 'right']}>
      <View style={{ gap: theme.space[2], paddingTop: theme.space[8] }}>
        <Badge label={t('common.demo')} tone="brand" />
        <Text variant="title">{t('auth.welcome')}</Text>
        <Text color="textSecondary">{t('auth.tagline')}</Text>
      </View>

      <View style={{ gap: theme.space[3] }}>
        <Button
          label={t('auth.continueWithApple')}
          variant="secondary"
          icon={Apple}
          fullWidth
          onPress={socialProvidersEnabled.apple ? undefined : socialNotice}
        />
        <Button
          label={t('auth.continueWithGoogle')}
          variant="secondary"
          fullWidth
          onPress={socialProvidersEnabled.google ? undefined : socialNotice}
        />
        <Button
          label={t('auth.continueWithPhone')}
          variant="secondary"
          icon={Smartphone}
          fullWidth
          onPress={socialNotice}
        />
        {notice ? (
          <Text variant="caption" color="textSecondary" accessibilityLiveRegion="polite">
            {notice}
          </Text>
        ) : null}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space[3] }}>
        <View
          style={{
            flex: 1,
            height: theme.borderWidth.hairline,
            backgroundColor: theme.colors.border,
          }}
        />
        <Text variant="caption" color="textTertiary">
          {t('common.or')}
        </Text>
        <View
          style={{
            flex: 1,
            height: theme.borderWidth.hairline,
            backgroundColor: theme.colors.border,
          }}
        />
      </View>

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
              textContentType="emailAddress"
              returnKeyType="next"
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
              secureToggle
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={() => void onSubmit()}
            />
          )}
        />
        {serverError ? (
          <Text variant="caption" color="error" accessibilityRole="alert">
            {t(serverError)}
          </Text>
        ) : null}
        <Button
          label={t('auth.signIn')}
          fullWidth
          size="lg"
          loading={form.formState.isSubmitting}
          onPress={() => void onSubmit()}
        />
        <Link href="/forgot-password" asChild>
          <Button label={t('auth.forgotPassword')} variant="ghost" size="sm" />
        </Link>
      </View>

      <View style={{ gap: theme.space[3], marginTop: 'auto' }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'center',
            flexWrap: 'wrap',
          }}
        >
          <Text variant="caption" color="textSecondary">
            {t('auth.noAccount')}
          </Text>
          <Button
            label={t('auth.signUp')}
            variant="ghost"
            size="sm"
            onPress={() => router.push('/sign-up')}
          />
        </View>
        <Button
          label={t('auth.continueAsGuest')}
          variant="ghost"
          fullWidth
          onPress={continueAsGuest}
        />
      </View>
    </Screen>
  );
}
