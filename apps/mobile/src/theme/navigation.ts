import type { Theme } from './theme';

/** Yığın ekranları için ortak, tema uyumlu başlık ayarları. */
export function stackHeaderOptions(theme: Theme) {
  return {
    headerShown: true,
    headerShadowVisible: false,
    headerBackButtonDisplayMode: 'minimal' as const,
    headerTintColor: theme.colors.textPrimary,
    headerStyle: { backgroundColor: theme.colors.background },
    headerTitleStyle: {
      fontFamily: theme.typography.subheading.fontFamily,
      fontSize: theme.typography.subheading.fontSize,
      color: theme.colors.textPrimary,
    },
    contentStyle: { backgroundColor: theme.colors.background },
  };
}
