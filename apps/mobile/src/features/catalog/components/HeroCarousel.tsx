import { COLOR_FAMILY_SWATCH } from '@tuny/domain';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pause, Play } from '@/components/ui/icons';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { ProductArt } from '@/components/product/ProductArt';
import { IconButton, PagerDots, Skeleton, Text } from '@/components/ui';
import { useReducedMotion } from '@/theme/motion';
import { useTheme } from '@/theme/theme';
import type { Banner } from '../api';
import { isPhotoUrl } from '../media';
import type { ArtKind } from '../types';

/** Otomatik kaydırma: kısa ilk gösterimden sonra durur (spec §5.2). */
const AUTO_INTERVAL_MS = 5000;
const AUTO_MAX_STEPS = 4;

/** demo:// banner'ları için çizim ve renk (gerçek kampanya görseli yok, spec §1.2). */
const DEMO_ART: Record<string, { kind: ArtKind; color: string }> = {
  winter: { kind: 'mont', color: COLOR_FAMILY_SWATCH.gray },
  organic: { kind: 'body', color: COLOR_FAMILY_SWATCH.green },
  newborn: { kind: 'set', color: COLOR_FAMILY_SWATCH.cream },
  muslin: { kind: 'pijama', color: COLOR_FAMILY_SWATCH.yellow },
  sale: { kind: 'elbise', color: COLOR_FAMILY_SWATCH.pink },
};

/** Kart oranı: fotoğraflı banner'lar mobil 4:5 kırpımla (spec §6.7), çizimler yatay. */
const PHOTO_ASPECT = 5 / 4;
const ART_ASPECT = 0.62;

export function bannerHref(b: Banner): string | null {
  if (!b.linkTarget) return null;
  switch (b.linkType) {
    case 'collection':
      return `/collection/${b.linkTarget}`;
    case 'category':
      return `/category/${b.linkTarget}`;
    case 'product':
      return `/product/${b.linkTarget}`;
    default:
      return null;
  }
}

export function HeroCarousel({
  banners,
  loading,
}: {
  banners: Banner[] | undefined;
  loading: boolean;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const { width: screen } = useWindowDimensions();
  const width = screen - theme.gutter * 2;
  // Kartlar aynı yükseklikte olmalı (yatay kaydırma); en az bir fotoğraf varsa 4:5 kullanılır.
  const hasPhoto = banners?.some((b) => isPhotoUrl(b.imageUrl)) ?? false;
  const height = width * (hasPhoto ? PHOTO_ASPECT : ART_ASPECT);
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const steps = useRef(0);
  const count = banners?.length ?? 0;

  useEffect(() => {
    if (!playing || reduced || count < 2) return;
    const id = setInterval(() => {
      steps.current += 1;
      if (steps.current > AUTO_MAX_STEPS) {
        setPlaying(false);
        return;
      }
      setIndex((i) => {
        const next = (i + 1) % count;
        ref.current?.scrollTo({ x: next * (width + theme.space[3]), animated: true });
        return next;
      });
    }, AUTO_INTERVAL_MS);
    return () => clearInterval(id);
  }, [playing, reduced, count, width, theme.space]);

  const onScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      setIndex(Math.round(e.nativeEvent.contentOffset.x / (width + theme.space[3])));
    },
    [width, theme.space],
  );

  if (loading) {
    return (
      <View style={{ paddingHorizontal: theme.gutter }}>
        <Skeleton height={height} radius="card" />
      </View>
    );
  }
  if (!count) return null;

  return (
    <View style={{ gap: theme.space[3] }}>
      <ScrollView
        ref={ref}
        horizontal
        snapToInterval={width + theme.space[3]}
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: theme.gutter, gap: theme.space[3] }}
        onScrollBeginDrag={() => setPlaying(false)} // kullanıcı dokununca kontrol onda
        onMomentumScrollEnd={onScrollEnd}
      >
        {banners!.map((b, i) => {
          const demoKey = b.imageUrl.startsWith('demo://') ? b.imageUrl.slice(7) : null;
          const art = demoKey ? DEMO_ART[demoKey] : undefined;
          const href = bannerHref(b);
          const label = `${b.title ?? b.alt}. ${t('home.bannerPosition', { index: i + 1, total: count })}`;

          if (isPhotoUrl(b.imageUrl)) {
            return (
              <Pressable
                key={b.id}
                accessibilityRole={href ? 'link' : 'image'}
                accessibilityLabel={label}
                onPress={href ? () => router.push(href as never) : undefined}
                style={{
                  width,
                  height,
                  borderRadius: theme.radius.card,
                  overflow: 'hidden',
                  backgroundColor: theme.colors.imageBackdrop,
                }}
              >
                <Image
                  source={{ uri: b.imageUrl }}
                  contentFit="cover"
                  transition={theme.motion.duration.base}
                  cachePolicy="memory-disk"
                  accessibilityIgnoresInvertColors
                  style={{ flex: 1 }}
                />
                {/* Metin fotoğraf üstüne doğrudan yazılmaz: krem kart her görselde kontrastı korur. */}
                <View
                  style={{
                    position: 'absolute',
                    left: theme.space[3],
                    right: theme.space[3],
                    bottom: theme.space[3],
                    padding: theme.space[4],
                    gap: theme.space[1],
                    borderRadius: theme.radius.card,
                    backgroundColor: theme.colors.surfaceRaised,
                  }}
                >
                  <Text variant="overline" color="primaryStrong">
                    {t('common.demo')}
                  </Text>
                  <Text variant="heading" numberOfLines={2}>
                    {b.title ?? b.alt}
                  </Text>
                </View>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={b.id}
              accessibilityRole={href ? 'link' : 'image'}
              accessibilityLabel={label}
              onPress={href ? () => router.push(href as never) : undefined}
              style={{
                width,
                height,
                borderRadius: theme.radius.card,
                overflow: 'hidden',
                backgroundColor: theme.colors.primarySubtle,
                flexDirection: 'row',
              }}
            >
              <View
                style={{
                  flex: 1.1,
                  padding: theme.space[5],
                  justifyContent: 'flex-end',
                  gap: theme.space[2],
                }}
              >
                <Text variant="overline" color="primaryStrong">
                  {t('common.demo')}
                </Text>
                <Text variant="heading" numberOfLines={3}>
                  {b.title ?? b.alt}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <ProductArt kind={art?.kind ?? 'body'} color={art?.color ?? ''} />
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: theme.space[2],
        }}
      >
        <PagerDots count={count} index={index} />
        {count > 1 && !reduced ? (
          <IconButton
            icon={playing ? Pause : Play}
            label={playing ? t('home.bannerPause') : t('home.bannerPlay')}
            color="textSecondary"
            onPress={() => {
              steps.current = 0;
              setPlaying((p) => !p);
            }}
          />
        ) : null}
      </View>
    </View>
  );
}
