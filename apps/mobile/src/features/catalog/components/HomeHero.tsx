import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Text } from '@/components/ui';
import { useTheme } from '@/theme/theme';
import HERO from '../../../../assets/brand/hero.webp';

/** Karşılama alanının yönlendirdiği koleksiyon. */
export const HERO_TARGET = '/collection/organik-seri';

/**
 * Ana sayfanın en üstündeki karşılama (hero) alanı. Görsel uygulamaya gömülüdür (data/images/manifest.json
 * → appHero); veritabanına bağlı değildir, ağ yokken de görünür. Metin fotoğrafın üstüne değil altına
 * yazılır: her ekran boyutunda ve iki temada okunurluk garanti (spec §6.2).
 */
export function HomeHero() {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View
      style={{
        marginHorizontal: theme.gutter,
        borderRadius: theme.radius.card,
        overflow: 'hidden',
        backgroundColor: theme.colors.surface,
      }}
    >
      <Image
        source={HERO}
        contentFit="cover"
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('home.heroAlt')}
        style={{ width: '100%', aspectRatio: 4 / 3 }}
      />
      <View style={{ padding: theme.space[5], gap: theme.space[2] }}>
        <Text variant="overline" color="primaryStrong">
          {t('home.heroOverline')}
        </Text>
        <Text variant="title" accessibilityRole="header">
          {t('home.heroTitle')}
        </Text>
        <Text color="textSecondary">{t('home.heroBody')}</Text>
        <View style={{ marginTop: theme.space[2] }}>
          <Button label={t('home.heroCta')} onPress={() => router.push(HERO_TARGET as never)} />
        </View>
      </View>
    </View>
  );
}
