import * as Haptics from 'expo-haptics';
import { memo, useMemo, useRef, useState } from 'react';
import { PanResponder, View, type LayoutChangeEvent } from 'react-native';
import { useTheme } from '@/theme/theme';

export interface RangeSliderProps {
  min: number;
  max: number;
  step: number;
  low: number;
  high: number;
  onChange: (low: number, high: number) => void;
  /** Her tutamaç için ekran okuyucu etiketi ve değer metni. */
  lowLabel: string;
  highLabel: string;
  formatValue: (v: number) => string;
  testID?: string;
}

/**
 * Çift uçlu kaydırıcı (spec §5.3 fiyat aralığı). Dokunmatik sürükleme + ekran okuyucuda
 * her tutamaç "ayarlanabilir" öğe olarak artır/azalt hareketiyle değişir.
 */
export const RangeSlider = memo(function RangeSlider({
  min,
  max,
  step,
  low,
  high,
  onChange,
  lowLabel,
  highLabel,
  formatValue,
  testID,
}: RangeSliderProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const thumb = theme.control.checkbox;
  const track = Math.max(1, width - thumb);
  const state = useRef({ low, high, startX: 0, active: 'low' as 'low' | 'high' });
  state.current.low = low;
  state.current.high = high;

  const toX = (v: number) => ((v - min) / (max - min)) * track;
  const toValue = (x: number) => {
    const raw = min + (Math.min(Math.max(x, 0), track) / track) * (max - min);
    return Math.round(raw / step) * step;
  };

  const responder = (which: 'low' | 'high') =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        state.current.active = which;
        state.current.startX = toX(which === 'low' ? state.current.low : state.current.high);
        void Haptics.selectionAsync();
      },
      onPanResponderMove: (_e, g) => {
        const v = toValue(state.current.startX + g.dx);
        if (which === 'low') onChange(Math.min(v, state.current.high - step), state.current.high);
        else onChange(state.current.low, Math.max(v, state.current.low + step));
      },
      onPanResponderTerminationRequest: () => false,
    });

  // Genişlik veya sınırlar değişince yeniden oluşturulur.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lowPan = useMemo(() => responder('low'), [track, min, max, step, onChange]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const highPan = useMemo(() => responder('high'), [track, min, max, step, onChange]);

  const adjust = (which: 'low' | 'high', dir: 1 | -1) => {
    if (which === 'low') onChange(Math.min(Math.max(min, low + dir * step), high - step), high);
    else onChange(low, Math.max(Math.min(max, high + dir * step), low + step));
  };

  const Thumb = (which: 'low' | 'high') => {
    const value = which === 'low' ? low : high;
    return (
      <View
        {...(which === 'low' ? lowPan : highPan).panHandlers}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={which === 'low' ? lowLabel : highLabel}
        accessibilityValue={{ min, max, now: value, text: formatValue(value) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) =>
          adjust(which, e.nativeEvent.actionName === 'increment' ? 1 : -1)
        }
        hitSlop={(theme.layout.minTouchTarget - thumb) / 2}
        style={{
          position: 'absolute',
          left: toX(value),
          width: thumb,
          height: thumb,
          borderRadius: theme.radius.pill,
          backgroundColor: theme.colors.background,
          borderWidth: theme.borderWidth.focus,
          borderColor: theme.colors.primaryStrong,
        }}
      />
    );
  };

  return (
    <View
      testID={testID}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      style={{ height: theme.layout.minTouchTarget, justifyContent: 'center' }}
    >
      <View
        style={{
          marginHorizontal: thumb / 2,
          height: theme.control.progressHeight,
          borderRadius: theme.radius.pill,
          backgroundColor: theme.colors.border,
        }}
      />
      {width > 0 ? (
        <>
          <View
            style={{
              position: 'absolute',
              left: toX(low) + thumb / 2,
              width: toX(high) - toX(low),
              height: theme.control.progressHeight,
              borderRadius: theme.radius.pill,
              backgroundColor: theme.colors.primary,
            }}
          />
          {Thumb('low')}
          {Thumb('high')}
        </>
      ) : null}
    </View>
  );
});
