import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Text } from '@/components/ui';
import { useTheme } from '@/theme/theme';
import EMBLEM from '../../assets/brand/logo-emblem.png';

/** logo-emblem.png en/boy oranı (scripts/gen-brand-assets.mjs üretir). */
const EMBLEM_RATIO = 286 / 256;

/**
 * Tuny Baby logosu: altın amblem (hilal + ayıcık) ve gerçek metin olarak marka adı. Yazı görsel değil
 * metindir (Cormorant Garamond), bu yüzden her boyutta keskin kalır. Amblem ve yazılar aynı koyu altın
 * tonda (primaryStrong, kremde 5,7:1). Ekran okuyucu yalnızca marka adını okur.
 */
export function BrandLogo({
  size = 'md',
  header = false,
}: {
  size?: 'sm' | 'md';
  header?: boolean;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const emblemH = size === 'md' ? 46 : 36;
  const wordSize = size === 'md' ? 24 : 20;
  return (
    <View
      accessible
      accessibilityRole={header ? 'header' : 'image'}
      accessibilityLabel={t('common.brandName')}
      style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space[2] }}
    >
      <Image
        source={EMBLEM}
        tintColor={theme.colors.primaryStrong}
        contentFit="contain"
        style={{ height: emblemH, width: Math.round(emblemH * EMBLEM_RATIO) }}
      />
      <View>
        <Text
          color="primaryStrong"
          style={{
            fontFamily: theme.typography.title.fontFamily,
            fontSize: wordSize,
            lineHeight: wordSize + 2,
            letterSpacing: 3,
          }}
        >
          {t('common.brand')}
        </Text>
        <Text
          color="primaryStrong"
          style={{
            fontFamily: theme.typography.overline.fontFamily,
            fontSize: 9,
            lineHeight: 12,
            letterSpacing: 2.6,
          }}
        >
          {t('common.brandTagline')}
        </Text>
      </View>
    </View>
  );
}
