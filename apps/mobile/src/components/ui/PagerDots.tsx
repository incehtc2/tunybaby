import { memo } from 'react';
import { View } from 'react-native';
import { useTheme } from '@/theme/theme';

/** Sayfa göstergesi (galeri, banner). Görseldir; konum bilgisini kapsayıcı ekran okuyucuya verir. */
export const PagerDots = memo(function PagerDots({
  count,
  index,
}: {
  count: number;
  index: number;
}) {
  const theme = useTheme();
  if (count < 2) return null;
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{ flexDirection: 'row', justifyContent: 'center', gap: theme.space[2] }}
    >
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={{
            width: i === index ? theme.space[5] : theme.space[2],
            height: theme.space[2],
            borderRadius: theme.radius.pill,
            backgroundColor: i === index ? theme.colors.primaryStrong : theme.colors.borderStrong,
          }}
        />
      ))}
    </View>
  );
});
