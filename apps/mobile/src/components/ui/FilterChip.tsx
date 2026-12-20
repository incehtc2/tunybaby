import { Check, X } from '@/components/ui/icons';
import { memo } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '@/theme/theme';
import { Text } from './Text';

export interface FilterChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  /** "removable": seçili filtre çipi, X ile kaldırılır (spec §5.3). */
  mode?: 'toggle' | 'removable';
  /** Renk filtresinde örnek. Değer veriden gelir. */
  swatch?: string;
  accessibilityLabel?: string;
}

export const FilterChip = memo(function FilterChip({
  label,
  selected = false,
  onPress,
  mode = 'toggle',
  swatch,
  accessibilityLabel,
}: FilterChipProps) {
  const theme = useTheme();
  const active = selected || mode === 'removable';
  return (
    <Pressable
      accessibilityRole={mode === 'toggle' ? 'checkbox' : 'button'}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={mode === 'toggle' ? { checked: selected } : undefined}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space[2],
        minHeight: theme.control.heightSm,
        paddingHorizontal: theme.space[3],
        borderRadius: theme.radius.pill,
        borderWidth: active ? theme.borderWidth.strong : theme.borderWidth.hairline,
        borderColor: active ? theme.colors.primaryStrong : theme.colors.borderStrong,
        backgroundColor: active ? theme.colors.primarySubtle : theme.colors.surfaceRaised,
        opacity: pressed ? 0.7 : 1,
      })}
      hitSlop={(theme.layout.minTouchTarget - theme.control.heightSm) / 2}
    >
      {swatch ? (
        <View
          style={{
            width: theme.iconSize.sm,
            height: theme.iconSize.sm,
            borderRadius: theme.radius.pill,
            backgroundColor: swatch,
            borderWidth: theme.borderWidth.hairline,
            borderColor: theme.colors.borderStrong,
          }}
        />
      ) : null}
      <Text variant="label" color={active ? 'primaryStrong' : 'textPrimary'}>
        {label}
      </Text>
      {mode === 'removable' ? (
        <X
          size={theme.iconSize.sm}
          color={theme.colors.primaryStrong}
          strokeWidth={theme.iconStroke}
        />
      ) : selected ? (
        <Check
          size={theme.iconSize.sm}
          color={theme.colors.primaryStrong}
          strokeWidth={theme.iconStroke}
        />
      ) : null}
    </Pressable>
  );
});
