import {
  Baby,
  Cloud,
  Flower2,
  Gift,
  Rocket,
  Sailboat,
  Shirt,
  Sparkles,
  type LucideIcon,
} from '@/components/ui/icons';
import { memo } from 'react';
import { View } from 'react-native';
import { useTheme } from '@/theme/theme';

/** Veritabanındaki kategori ikon adı → Lucide ikonu (tek ikon seti, spec §6.7). */
const ICONS: Record<string, LucideIcon> = {
  baby: Baby,
  flower: Flower2,
  sailboat: Sailboat,
  cloud: Cloud,
  sparkles: Sparkles,
  rocket: Rocket,
  shirt: Shirt,
  gift: Gift,
};

export const CategoryIcon = memo(function CategoryIcon({
  name,
  size = 'md',
}: {
  name: string | null;
  size?: 'md' | 'lg';
}) {
  const theme = useTheme();
  const Icon = ICONS[name ?? ''] ?? Shirt;
  const box = size === 'lg' ? theme.space[16] : theme.space[10];
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={{
        width: box,
        height: box,
        borderRadius: theme.radius.pill,
        backgroundColor: theme.colors.primarySubtle,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon
        size={size === 'lg' ? theme.iconSize.xl : theme.iconSize.md}
        color={theme.colors.primaryStrong}
        strokeWidth={theme.iconStroke}
      />
    </View>
  );
});
