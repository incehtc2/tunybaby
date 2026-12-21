import '@/i18n';
import '@/lib/network';
import { CormorantGaramond_600SemiBold } from '@expo-google-fonts/cormorant-garamond';
import { Montserrat_400Regular, Montserrat_600SemiBold } from '@expo-google-fonts/montserrat';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastHost } from '@/components/ui';
import { SessionProvider, useSession } from '@/features/auth/session';
import { useMergeGuestFavoritesOnLogin } from '@/features/favorites/favorites';
import { WEB_APP_MAX_WIDTH } from '@/lib/layout';
import { queryClient } from '@/lib/query-client';
import { stackHeaderOptions } from '@/theme/navigation';
import { ThemeProvider, useTheme } from '@/theme/theme';

/**
 * Kök yığının tabanı her zaman mağaza (sekmeler). Uygulama doğrudan bir alt sayfayla (ör. /sign-in)
 * açılsa bile altında mağaza olur; geri/kapat mağazaya döner. Açılış ekranı mağaza ana sayfasıdır.
 */
export const unstable_settings = { anchor: '(tabs)' };

void SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const theme = useTheme();
  const status = useSession((s) => s.status);
  const [fontsLoaded] = useFonts({
    Montserrat_400Regular,
    Montserrat_600SemiBold,
    CormorantGaramond_600SemiBold,
  });
  const ready = fontsLoaded && status !== 'loading';
  useMergeGuestFavoritesOnLogin();

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    // Web önizlemesi: telefon genişliğinde ortalanmış sütun; telefonda tam ekran (lib/layout).
    <View
      style={{
        flex: 1,
        backgroundColor: theme.colors.surface,
        alignItems: Platform.OS === 'web' ? 'center' : 'stretch',
      }}
    >
      <View
        style={{
          flex: 1,
          width: '100%',
          maxWidth: Platform.OS === 'web' ? WEB_APP_MAX_WIDTH : undefined,
          backgroundColor: theme.colors.background,
        }}
      >
        <StatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme.colors.background },
            animation: 'default', // platform varsayılanı (spec §6.6)
          }}
        >
          <Stack.Screen name="(tabs)" />
          {/* Giriş mağazanın üstüne açılır, kapatılınca kullanıcı kaldığı yere döner. */}
          <Stack.Screen name="(auth)" options={{ presentation: 'modal' }} />
          <Stack.Screen name="product/[slug]" options={stackHeaderOptions(theme)} />
          <Stack.Screen name="category/[slug]" options={stackHeaderOptions(theme)} />
          <Stack.Screen name="collection/[slug]" options={stackHeaderOptions(theme)} />
          <Stack.Screen name="cart" options={stackHeaderOptions(theme)} />
          <Stack.Screen name="checkout" options={stackHeaderOptions(theme)} />
          <Stack.Screen
            name="payment"
            options={{ ...stackHeaderOptions(theme), presentation: 'modal' }}
          />
          <Stack.Screen
            name="order-confirmation"
            options={{ headerShown: false, gestureEnabled: false }}
          />
          <Stack.Screen name="legal/[doc]" options={stackHeaderOptions(theme)} />
          <Stack.Screen name="help" options={stackHeaderOptions(theme)} />
          <Stack.Screen name="orders/index" options={stackHeaderOptions(theme)} />
          <Stack.Screen name="orders/[id]" options={stackHeaderOptions(theme)} />
          <Stack.Screen name="orders/[id]/return" options={stackHeaderOptions(theme)} />
          <Stack.Screen name="orders/lookup" options={stackHeaderOptions(theme)} />
          <Stack.Screen
            name="review/[slug]"
            options={{ ...stackHeaderOptions(theme), presentation: 'modal' }}
          />
          <Stack.Screen name="notifications" options={stackHeaderOptions(theme)} />
          <Stack.Screen name="addresses" options={stackHeaderOptions(theme)} />
          <Stack.Screen
            name="dev/components"
            options={{ ...stackHeaderOptions(theme), title: '' }}
          />
        </Stack>
        <ToastHost />
      </View>
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <SessionProvider>
            <RootNavigator />
          </SessionProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
