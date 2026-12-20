import type { ColorToken } from '@tuny/tokens';
import * as Haptics from 'expo-haptics';
import type { LucideIcon } from '@/components/ui/icons';
import { memo, useCallback } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type PressableProps,
} from 'react-native';
import { useTheme } from '@/theme/theme';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: LucideIcon;
  fullWidth?: boolean;
  /** Basışta hafif titreşim (spec §6.1 mikro etkileşim). */
  haptic?: boolean;
}

const palette: Record<
  ButtonVariant,
  { bg: ColorToken | null; fg: ColorToken; border: ColorToken | null }
> = {
  primary: { bg: 'primary', fg: 'onPrimary', border: null },
  secondary: { bg: null, fg: 'textPrimary', border: 'borderStrong' },
  ghost: { bg: null, fg: 'primaryStrong', border: null },
  destructive: { bg: 'error', fg: 'textInverse', border: null },
};

/**
 * Durumlar: normal, basılı, devre dışı, yükleniyor (spec §6.5).
 * Yükleniyor durumunda etiket görünmez ama yerini korur → buton genişliği zıplamaz.
 */
export const Button = memo(function Button({
  label,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  icon: Icon,
  fullWidth,
  haptic = false,
  onPress,
  accessibilityHint,
  ...rest
}: ButtonProps) {
  const theme = useTheme();
  const p = palette[variant];
  const inactive = disabled || loading;
  const height = {
    sm: theme.control.heightSm,
    md: theme.control.heightMd,
    lg: theme.control.heightLg,
  }[size];
  const fg = theme.colors[p.fg];

  const handlePress = useCallback(
    (e: GestureResponderEvent) => {
      if (haptic) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onPress?.(e);
    },
    [haptic, onPress],
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: loading }}
      disabled={inactive}
      onPress={handlePress}
      hitSlop={
        height < theme.layout.minTouchTarget
          ? (theme.layout.minTouchTarget - height) / 2
          : undefined
      }
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: height,
          paddingHorizontal: size === 'sm' ? theme.space[4] : theme.space[6],
          borderRadius: theme.radius.pill,
          backgroundColor: p.bg
            ? theme.colors[pressed && variant === 'primary' ? 'primaryHover' : p.bg]
            : 'transparent',
          borderWidth: p.border ? theme.borderWidth.strong : 0,
          borderColor: p.border ? theme.colors[p.border] : undefined,
          opacity: disabled && !loading ? 0.45 : pressed ? 0.85 : 1,
          alignSelf: fullWidth ? 'stretch' : 'auto',
        },
      ]}
      {...rest}
    >
      <View style={[styles.content, { gap: theme.space[2], opacity: loading ? 0 : 1 }]}>
        {Icon ? <Icon size={theme.iconSize.md} color={fg} strokeWidth={theme.iconStroke} /> : null}
        <Text
          variant={size === 'sm' ? 'label' : 'bodyStrong'}
          color={p.fg}
          numberOfLines={2}
          align="center"
        >
          {label}
        </Text>
      </View>
      {loading ? <ActivityIndicator style={StyleSheet.absoluteFill} color={fg} /> : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
