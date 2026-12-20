import { Redirect, Tabs } from 'expo-router';
import {
  Compass,
  Heart,
  LayoutGrid,
  Search,
  UserRound,
  type LucideIcon,
} from '@/components/ui/icons';
import { useTranslation } from 'react-i18next';
import type { ColorValue } from 'react-native';
import { useSession } from '@/features/auth/session';
import { useTheme } from '@/theme/theme';

/** Alt sekme çubuğu, 5 sekme (spec §4.1). Sepet ikonu Faz 3'te üst bara eklenecek. */
export default function TabsLayout() {
  const theme = useTheme();
  const { t } = useTranslation();
  const entered = useSession((s) => s.status === 'signedIn' || s.guest);
  if (!entered) return <Redirect href="/sign-in" />;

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
      <Tabs.Screen name="search" options={{ title: t('tabs.search'), tabBarIcon: icon(Search) }} />
      <Tabs.Screen
        name="favorites"
        options={{ title: t('tabs.favorites'), tabBarIcon: icon(Heart) }}
      />
      <Tabs.Screen
        name="account"
        options={{ title: t('tabs.account'), tabBarIcon: icon(UserRound) }}
      />
    </Tabs>
  );
}
