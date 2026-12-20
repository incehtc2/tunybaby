import type { RadiusToken } from '@tuny/tokens';
import { memo, useEffect, useRef } from 'react';
import { Animated, Easing, type DimensionValue } from 'react-native';
import { useReducedMotion } from '@/theme/motion';
import { useTheme } from '@/theme/theme';

export interface SkeletonProps {
  width?: DimensionValue;
  height?: DimensionValue;
  aspectRatio?: number;
  radius?: RadiusToken;
}

/**
 * İçerik şekline uygun iskelet; yavaş ve hafif nabız (spec §6.6).
 * Reduce Motion açıkken animasyonsuz sabit blok. Ekran okuyucudan gizlidir;
 * yükleniyor bilgisini kapsayıcı ekran verir.
 */
export const Skeleton = memo(function Skeleton({
  width = '100%',
  height,
  aspectRatio,
  radius = 'sm',
}: SkeletonProps) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: theme.motion.shimmerDuration / 2,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: theme.motion.shimmerDuration / 2,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduced, theme.motion.shimmerDuration]);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width,
        height,
        aspectRatio,
        borderRadius: theme.radius[radius],
        backgroundColor: theme.colors.skeleton,
        opacity: reduced ? 1 : pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.55] }),
      }}
    />
  );
});
