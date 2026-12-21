import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme';
import LOGO from '../../assets/brand/logo-horizontal.png';
/** logo-horizontal.png en/boy oranı (scripts/gen-brand-assets.mjs üretir). */
const RATIO = 602 / 160;

/**
 * Yatay Tuny Baby logosu (amblem + yazı). Görsel beyaz-saydamdır; rengi temadan (accent) verilir,
 * koyu temada da token rengiyle görünür. Ekran okuyucu marka adını okur.
 */
export function BrandLogo({ height = 32, header = false }: { height?: number; header?: boolean }) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <Image
      source={LOGO}
      tintColor={theme.colors.accent}
      contentFit="contain"
      accessible
      accessibilityRole={header ? 'header' : 'image'}
      accessibilityLabel={t('common.brandName')}
      style={{ height, width: Math.round(height * RATIO) }}
    />
  );
}
