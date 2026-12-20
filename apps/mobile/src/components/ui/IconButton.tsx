import type { ColorToken } from '@tuny/tokens';
import type { LucideIcon } from '@/components/ui/icons';
import { memo } from 'react';
import { Pressable, View, type PressableProps } from 'react-native';
import { useTheme } from '@/theme/theme';
import { Text } from './Text';

export interface IconButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  icon: LucideIcon;
  /** Ekran okuyucu etiketi zorunlu: ikon tek başına anlam taşımaz (spec §16.9). */
  label: string;
  color?: ColorToken;
  /** Dolu ikon (ör. favoride kalp). */
  filled?: boolean;
  /** Üstte sayaç rozeti (ör. sepet adedi). */
  badgeCount?: number;
  surface?: 'none' | 'raised';
}

/** 48×48 dokunma alanlı ikon düğmesi (spec §6.4). */
export const IconButton = memo(function IconButton({
  icon: Icon,
  label,
  color = 'textPrimary',
  filled,
  badgeCount,
  surface = 'none',
  accessibilityState,
  ...rest
}: IconButtonProps) {
  const theme = useTheme();
  const c = theme.colors[color];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={accessibilityState}
      hitSlop={theme.space[1]}
      style={({ pressed }) => ({
        width: theme.layout.minTouchTarget,
        height: theme.layout.minTouchTarget,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: theme.radius.pill,
        backgroundColor: surface === 'raised' ? theme.colors.surfaceRaised : 'transparent',
        opacity: pressed ? 0.6 : 1,
      })}
      {...rest}
    >
      <Icon
        size={theme.iconSize.lg}
        color={c}
        fill={filled ? c : 'transparent'}
        strokeWidth={theme.iconStroke}
      />
      {badgeCount ? (
        <View
          importantForAccessibility="no-hide-descendants"
          style={{
            position: 'absolute',
            top: theme.space[1],
            right: theme.space[1],
            minWidth: theme.iconSize.sm + theme.space[1],
            paddingHorizontal: theme.space[1],
            borderRadius: theme.radius.pill,
            backgroundColor: theme.colors.primaryStrong,
            alignItems: 'center',
          }}
        >
          <Text variant="overline" color="textInverse" tabular>
            {badgeCount > 99 ? '99+' : badgeCount}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
});
