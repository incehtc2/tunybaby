import { Redirect, Stack } from 'expo-router';
import { useSession } from '@/features/auth/session';
import { useTheme } from '@/theme/theme';

export const unstable_settings = { initialRouteName: 'sign-in' };

/** Giriş yapmış veya misafir olarak devam eden kullanıcı auth ekranlarını görmez. */
export default function AuthLayout() {
  const theme = useTheme();
  const entered = useSession((s) => s.status === 'signedIn' || s.guest);
  if (entered) return <Redirect href="/" />;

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
