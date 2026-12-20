import { memo } from 'react';
import { View } from 'react-native';
import { useTheme } from '@/theme/theme';

/** İlerleme çubuğu (ör. ücretsiz kargo eşiği, spec §5.7). Değer 0–1. */
export const ProgressBar = memo(function ProgressBar({
  value,
  label,
}: {
  value: number;
  label: string;
}) {
  const theme = useTheme();
  const v = Math.min(1, Math.max(0, value));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
      style={{
        height: theme.control.progressHeight,
        borderRadius: theme.radius.pill,
        backgroundColor: theme.colors.border,
        overflow: 'hidden',
      }}
    >
      <View
        style={{ width: `${v * 100}%`, height: '100%', backgroundColor: theme.colors.primary }}
      />
    </View>
  );
});
