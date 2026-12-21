import { Image } from 'expo-image';
import type { ColorToken } from '@tuny/tokens';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme';
import LOGO from '../../assets/brand/logo-horizontal.png';
/** logo-horizontal.png en/boy oranı (scripts/gen-brand-assets.mjs üretir). */
const RATIO = 602 / 160;

/**
 * Yatay Tuny Baby logosu (amblem + yazı). Görsel beyaz-saydamdır; rengi temadan verilir (varsayılan accent;
 * koyu üst çubukta onBrandBar),
 * koyu temada da token rengiyle görünür. Ekran okuyucu marka adını okur.
 */
export function BrandLogo({
  height = 32,
  header = false,
  color = 'accent',
}: {
  height?: number;
  header?: boolean;
  color?: ColorToken;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <Image
      source={LOGO}
      tintColor={theme.colors[color]}
      contentFit="contain"
      accessible
      accessibilityRole={header ? 'header' : 'image'}
      accessibilityLabel={t('common.brandName')}
      style={{ height, width: Math.round(height * RATIO) }}
    />
  );
}
