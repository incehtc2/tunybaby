import { memo } from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui';
import { useTheme } from '@/theme/theme';

/**
 * Fotoğraf yokken (ör. eski bir sepet satırı) gösterilen sade marka yer tutucusu. Ürün çizimlerinin
 * yerini aldı (karar 2026-12-21): mağazada yalnızca gerçek ürün fotoğrafları görünür.
 * Dekoratiftir; erişilebilir ad, onu saran görsel kapsayıcıdan gelir.
 */
export const ImagePlaceholder = memo(function ImagePlaceholder({ compact }: { compact?: boolean }) {
  const theme = useTheme();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.surface,
      }}
    >
      {compact ? null : (
        <Text variant="heading" color="accent" numberOfLines={1}>
          Tuny Baby
        </Text>
      )}
    </View>
  );
});
