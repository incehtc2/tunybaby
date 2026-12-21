import type { ColorToken } from '@tuny/tokens';
import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View, type TextStyle } from 'react-native';
import { Text } from '@/components/ui';
import { useTheme } from '@/theme/theme';
import EMBLEM from '../../assets/brand/logo-emblem.png';

/** logo-emblem.png en/boy oranı (scripts/gen-brand-assets.mjs üretir). */
const EMBLEM_RATIO = 286 / 256;

/** Kabartma katmanlarının kayması (px): ışık sol üstten, gölge sağ alttan. */
const RELIEF = 0.9;

/**
 * Kabartma (emboss) etkisi: aynı öğe üç katman çizilir. Açık "ışık" katmanı sol üste, koyu altın "gölge"
 * katmanı sağ alta kayar; üstte altın ana katman durur (kâğıda basılmış altın varak görünümü).
 * Katmanlar dekoratiftir ve ekran okuyucudan gizlidir.
 */
function Embossed({
  render,
  main,
  light,
  shadow,
}: {
  render: (color: ColorToken) => ReactNode;
  main: ColorToken;
  light: ColorToken;
  shadow: ColorToken;
}) {
  return (
    <View>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', left: -RELIEF, top: -RELIEF, right: RELIEF, bottom: RELIEF }}
      >
        {render(light)}
      </View>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          position: 'absolute',
          left: RELIEF,
          top: RELIEF,
          right: -RELIEF,
          bottom: -RELIEF,
          opacity: 0.5,
        }}
      >
        {render(shadow)}
      </View>
      {render(main)}
    </View>
  );
}

/**
 * Tuny Baby logosu: kabartma altın amblem (hilal + ayıcık) ve marka adı. Yazı görsel değil gerçek metindir
 * (Cormorant Garamond), her boyutta keskin kalır. Marka adı büyük yazıdır: altın (accent) kremde 3,4:1,
 * büyük yazı eşiği 3:1. Küçük alt yazı metin için onaylı koyu altın (primaryStrong, 5,7:1).
 * Ekran okuyucu yalnızca marka adını okur.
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
  const emblemH = size === 'md' ? 50 : 38;
  const wordSize = size === 'md' ? 26 : 21;
  const word: TextStyle = {
    fontFamily: theme.typography.title.fontFamily,
    fontSize: wordSize,
    lineHeight: wordSize + 2,
    letterSpacing: 3.2,
  };
  return (
    <View
      accessible
      accessibilityRole={header ? 'header' : 'image'}
      accessibilityLabel={t('common.brandName')}
      style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space[2] }}
    >
      {/* Amblemin çizgileri ince: bir ton koyu altın, gölgesi koyu kahve. */}
      <Embossed
        main="primaryStrong"
        light="surfaceRaised"
        shadow="textPrimary"
        render={(c) => (
          <Image
            source={EMBLEM}
            tintColor={theme.colors[c]}
            contentFit="contain"
            style={{ height: emblemH, width: Math.round(emblemH * EMBLEM_RATIO) }}
          />
        )}
      />
      <View>
        <Embossed
          main="accent"
          light="surfaceRaised"
          shadow="primaryStrong"
          render={(c) => (
            <Text color={c} style={word} numberOfLines={1}>
              {t('common.brand')}
            </Text>
          )}
        />
        <Text
          color="primaryStrong"
          style={{
            fontFamily: theme.typography.overline.fontFamily,
            fontSize: 9,
            lineHeight: 12,
            letterSpacing: 2.8,
            marginTop: 2,
          }}
        >
          {t('common.brandTagline')}
        </Text>
      </View>
    </View>
  );
}
