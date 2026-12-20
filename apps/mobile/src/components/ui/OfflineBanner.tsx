import { WifiOff } from '@/components/ui/icons';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useIsOnline } from '@/lib/network';
import { useTheme } from '@/theme/theme';
import { Text } from './Text';

/** Çevrimdışıyken ekranın üstünde ince şerit; içerik önbellekten gösterilmeye devam eder (spec §8). */
export const OfflineBanner = memo(function OfflineBanner() {
  const online = useIsOnline();
  const theme = useTheme();
  const { t } = useTranslation();
  if (online) return null;
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: theme.space[2],
        paddingVertical: theme.space[2],
        backgroundColor: theme.colors.warningBg,
      }}
    >
      <WifiOff
        size={theme.iconSize.sm}
        color={theme.colors.warning}
        strokeWidth={theme.iconStroke}
      />
      <Text variant="label" color="warning">
        {t('state.offlineBanner')}
      </Text>
    </View>
  );
});
