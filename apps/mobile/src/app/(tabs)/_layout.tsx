import { router, Tabs } from 'expo-router';
import {
  Compass,
  Heart,
  LayoutGrid,
  ShoppingBag,
  UserRound,
  type LucideIcon,
} from '@/components/ui/icons';
import { useTranslation } from 'react-i18next';
import type { ColorValue } from 'react-native';
import { useCartCount } from '@/features/cart/store';
import { useTheme } from '@/theme/theme';

/**
 * Alt sekme çubuğu, 5 sekme: Keşfet · Kategoriler · Favoriler · Sepetim · Hesabım. Giriş istemez.
 * TODO(spec): §4.1'deki "Ara" sekmesi yerine "Sepetim" (karar 2026-12-21); arama ana sayfadaki arama
 * çubuğundan açılır, /search sayfası korunur.
 */
export default function TabsLayout() {
  const theme = useTheme();
  const { t } = useTranslation();
  const cartCount = useCartCount();
  const icon =
    (Icon: LucideIcon) =>
    ({ color, focused }: { color: ColorValue; focused: boolean }) => (
      <Icon
        size={theme.iconSize.lg}
        color={color as string}
        strokeWidth={focused ? theme.iconStroke + 0.5 : theme.iconStroke}
      />
    );

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primaryStrong,
        tabBarInactiveTintColor: theme.colors.textSecondary,
        tabBarStyle: {
          backgroundColor: theme.colors.background,
          borderTopColor: theme.colors.border,
        },
        tabBarLabelStyle: {
          fontFamily: theme.typography.overline.fontFamily,
          fontSize: theme.typography.overline.fontSize,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: t('tabs.discover'), tabBarIcon: icon(Compass) }}
      />
      <Tabs.Screen
        name="categories"
        options={{ title: t('tabs.categories'), tabBarIcon: icon(LayoutGrid) }}
      />
      {/* Arama sekmede değil; ana sayfadaki arama çubuğu açar. */}
      <Tabs.Screen name="search" options={{ href: null, title: t('tabs.search') }} />
      <Tabs.Screen
        name="favorites"
        options={{ title: t('tabs.favorites'), tabBarIcon: icon(Heart) }}
      />
      <Tabs.Screen
        name="sepet"
        options={{
          title: t('tabs.cart'),
          tabBarIcon: icon(ShoppingBag),
          tabBarBadge: cartCount > 0 ? cartCount : undefined,
          tabBarAccessibilityLabel:
            cartCount > 0 ? t('tabs.cartWithCount', { count: cartCount }) : t('tabs.cart'),
          tabBarBadgeStyle: {
            backgroundColor: theme.colors.primaryStrong,
            color: theme.colors.textInverse,
            fontFamily: theme.typography.overline.fontFamily,
          },
        }}
        listeners={{
          // Sepet, kendi başlığı ve geri tuşu olan sayfa olarak açılır (ödemeye geçiş akışı aynı kalır).
          tabPress: (e) => {
            e.preventDefault();
            router.push('/cart');
          },
        }}
      />
      <Tabs.Screen
        name="account"
        options={{ title: t('tabs.account'), tabBarIcon: icon(UserRound) }}
      />
    </Tabs>
  );
}
