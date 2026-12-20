import type { ColorToken, TextVariant } from '@tuny/tokens';
import { memo } from 'react';
import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { useTheme } from '@/theme/theme';

export interface TextProps extends RNTextProps {
  variant?: TextVariant;
  color?: ColorToken;
  align?: 'auto' | 'left' | 'center' | 'right';
  /** Fiyat gibi sayısal içerikte eşit genişlikli rakamlar (spec §6.3). */
  tabular?: boolean;
  strikethrough?: boolean;
}

/**
 * Tipografi bileşeni. Dynamic Type desteklenir (spec §7): `allowFontScaling` açık,
 * metin kesilmez, sarar. Başlıklar ekran okuyucuya "header" olarak bildirilir.
 */
export const Text = memo(function Text({
  variant = 'body',
  color = 'textPrimary',
  align,
  tabular,
  strikethrough,
  style,
  ...rest
}: TextProps) {
  const theme = useTheme();
  const t = theme.typography[variant];
  const isHeading = variant === 'display' || variant === 'title' || variant === 'heading';
  return (
    <RNText
      accessibilityRole={isHeading ? 'header' : undefined}
      allowFontScaling
      maxFontSizeMultiplier={2}
      style={[
        {
          fontFamily: t.fontFamily,
          fontSize: t.fontSize,
          lineHeight: t.lineHeight,
          letterSpacing: t.letterSpacing,
          textTransform: t.textTransform,
          color: theme.colors[color],
          textAlign: align,
          fontVariant: tabular ? ['tabular-nums'] : undefined,
          textDecorationLine: strikethrough ? 'line-through' : undefined,
        },
        style,
      ]}
      {...rest}
    />
  );
});
