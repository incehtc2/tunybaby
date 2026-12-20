import type { ColorToken } from '@tuny/tokens';
import { memo } from 'react';
import { View } from 'react-native';
import { useTheme } from '@/theme/theme';
import { Text } from './Text';

export type BadgeTone = 'neutral' | 'brand' | 'sale' | 'warning' | 'success' | 'muted';

const tones: Record<BadgeTone, { bg: ColorToken; fg: ColorToken }> = {
  neutral: { bg: 'surface', fg: 'textPrimary' },
  brand: { bg: 'primarySubtle', fg: 'primaryStrong' },
  sale: { bg: 'errorBg', fg: 'error' },
  warning: { bg: 'warningBg', fg: 'warning' },
  success: { bg: 'successBg', fg: 'success' },
  muted: { bg: 'surface', fg: 'textTertiary' },
};

/** Rozetler: "Yeni", "İndirim %X", "Son N adet", "Tükendi", "Demo" (spec §5.3). Renk + metin birlikte. */
export const Badge = memo(function Badge({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: BadgeTone;
}) {
  const theme = useTheme();
  const c = tones[tone];
  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={label}
      style={{
        alignSelf: 'flex-start',
        backgroundColor: theme.colors[c.bg],
        borderRadius: theme.radius.sm,
        paddingHorizontal: theme.space[2],
        paddingVertical: theme.space[1],
      }}
    >
      <Text variant="overline" color={c.fg}>
        {label}
      </Text>
    </View>
  );
});
