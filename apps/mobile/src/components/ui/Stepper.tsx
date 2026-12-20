import * as Haptics from 'expo-haptics';
import { Minus, Plus, type LucideIcon } from '@/components/ui/icons';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useTheme } from '@/theme/theme';
import { Text } from './Text';

export interface StepperProps {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  /** Stok veya sepet sınırı. Sınırın sunucuda da doğrulandığını unutma (spec §3.2). */
  max?: number;
  disabled?: boolean;
}

interface StepButtonProps {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  off: boolean;
}

const StepButton = memo(function StepButton({ icon: Icon, label, onPress, off }: StepButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => ({
        width: theme.layout.minTouchTarget,
        height: theme.layout.minTouchTarget,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: off ? 0.35 : pressed ? 0.6 : 1,
      })}
    >
      <Icon
        size={theme.iconSize.md}
        color={theme.colors.textPrimary}
        strokeWidth={theme.iconStroke}
      />
    </Pressable>
  );
});

/** Adet kontrolü (+/-). Ekran okuyucuda "ayarlanabilir" olarak, kaydırma hareketiyle değişir. */
export const Stepper = memo(function Stepper({
  value,
  onChange,
  min = 1,
  max = 20,
  disabled,
}: StepperProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const set = (next: number) => {
    if (next < min || next > max || next === value) return;
    void Haptics.selectionAsync();
    onChange(next);
  };

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={t('a11y.quantity', { count: value })}
      accessibilityValue={{ min, max, now: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) =>
        set(e.nativeEvent.actionName === 'increment' ? value + 1 : value - 1)
      }
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        borderWidth: theme.borderWidth.hairline,
        borderColor: theme.colors.borderStrong,
        borderRadius: theme.radius.pill,
      }}
    >
      <StepButton
        icon={Minus}
        label={t('a11y.decrease')}
        onPress={() => set(value - 1)}
        off={!!disabled || value <= min}
      />
      <Text variant="bodyStrong" tabular style={{ minWidth: theme.space[6] }} align="center">
        {value}
      </Text>
      <StepButton
        icon={Plus}
        label={t('a11y.increase')}
        onPress={() => set(value + 1)}
        off={!!disabled || value >= max}
      />
    </View>
  );
});
