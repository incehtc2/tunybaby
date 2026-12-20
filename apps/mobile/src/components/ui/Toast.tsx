import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { useTheme } from '@/theme/theme';
import { Text } from './Text';

/** Kısa geri bildirim mesajı (spec §6.5). Ekran okuyucuya da duyurulur. */
interface ToastState {
  message: string | null;
  id: number;
  show: (message: string) => void;
  hide: () => void;
}

export const useToast = create<ToastState>((set) => ({
  message: null,
  id: 0,
  show: (message) => {
    AccessibilityInfo.announceForAccessibility(message);
    set((s) => ({ message, id: s.id + 1 }));
  },
  hide: () => set({ message: null }),
}));

export const toast = (message: string) => useToast.getState().show(message);

const VISIBLE_MS = 2800;

/** Kök layout'ta bir kez yerleştirilir. */
export function ToastHost() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { message, id, hide } = useToast();
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!message) return;
    Animated.timing(opacity, {
      toValue: 1,
      duration: theme.motion.duration.fast,
      useNativeDriver: true,
    }).start();
    const timer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: theme.motion.duration.fast,
        useNativeDriver: true,
      }).start(() => hide());
    }, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [id, message, hide, opacity, theme.motion.duration.fast]);

  if (!message) return null;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: insets.bottom + theme.space[16],
        alignItems: 'center',
      }}
    >
      <Animated.View
        accessibilityLiveRegion="polite"
        style={{
          opacity,
          maxWidth: '90%',
          paddingHorizontal: theme.space[4],
          paddingVertical: theme.space[3],
          borderRadius: theme.radius.card,
          backgroundColor: theme.colors.textPrimary,
        }}
      >
        <Text variant="label" color="textInverse" align="center">
          {message}
        </Text>
      </Animated.View>
    </View>
  );
}
