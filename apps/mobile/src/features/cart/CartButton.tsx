import { router } from 'expo-router';
import { ShoppingBag } from '@/components/ui/icons';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated } from 'react-native';
import type { ColorToken } from '@tuny/tokens';
import { IconButton } from '@/components/ui';
import { useReducedMotion } from '@/theme/motion';
import { useTheme } from '@/theme/theme';
import { useCart, useCartCount } from './store';

/**
 * Üst sağdaki sepet ikonu + adet rozeti (spec §4.1). Sepete eklemede rozet kısa süre
 * büyüyüp küçülür (spec §6.6); Reduce Motion açıkken animasyon yapılmaz.
 */
export function CartButton({ color }: { color?: ColorToken } = {}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const count = useCartCount();
  const bump = useCart((s) => s.bump);
  const reduced = useReducedMotion();
  const [scale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!bump || reduced) return;
    Animated.sequence([
      Animated.timing(scale, {
        toValue: 1.25,
        duration: theme.motion.duration.fast / 2,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: theme.motion.duration.fast,
        useNativeDriver: true,
      }),
    ]).start();
  }, [bump, reduced, scale, theme.motion.duration.fast]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <IconButton
        icon={ShoppingBag}
        color={color}
        label={count ? t('home.cartCount', { count }) : t('home.cart')}
        badgeCount={count}
        onPress={() => router.push('/cart')}
      />
    </Animated.View>
  );
}
