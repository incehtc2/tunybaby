import { Redirect, Stack, useGlobalSearchParams } from 'expo-router';
import { safeRedirect } from '@/features/auth/redirect';
import { useSession } from '@/features/auth/session';
import { useTheme } from '@/theme/theme';

export const unstable_settings = { anchor: 'sign-in' };

/**
 * Giriş / üye ol / şifre sıfırlama. Mağazanın üstüne açılır, kapatılabilir. Giriş yapan kullanıcı
 * `redirect` parametresindeki yere (ör. ödeme adımı) döner; yoksa ana sayfaya.
 */
export default function AuthLayout() {
  const theme = useTheme();
  const { redirect } = useGlobalSearchParams<{ redirect?: string }>();
  const signedIn = useSession((s) => s.status === 'signedIn');
  if (signedIn) return <Redirect href={(safeRedirect(redirect) ?? '/') as never} />;

  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerTitle: '',
        headerTintColor: theme.colors.textPrimary,
        headerStyle: { backgroundColor: theme.colors.background },
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      <Stack.Screen name="sign-up" />
      <Stack.Screen name="forgot-password" />
    </Stack>
  );
}
