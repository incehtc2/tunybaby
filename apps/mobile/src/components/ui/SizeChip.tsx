import type { SizeCode } from '@tuny/domain';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';
import { useTheme } from '@/theme/theme';
import { Text } from './Text';

export type StockState = { kind: 'ok' } | { kind: 'low'; count: number } | { kind: 'out' };

export interface SizeChipProps {
  size: SizeCode;
  stock: StockState;
  selected: boolean;
  onPress: (size: SizeCode) => void;
}

/**
 * Beden çipi (spec §5.5): stokta olmayan beden üstü çizili ve soluk ama DOKUNULABİLİR
 * ("Stok gelince haber ver" akışını tetikler). Ekran okuyucu: "Beden 3–6 ay, stokta, seçili" (spec §7).
 */
export const SizeChip = memo(function SizeChip({ size, stock, selected, onPress }: SizeChipProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const label = t(`size.${size}`);
  const status =
    stock.kind === 'out'
      ? t('a11y.outOfStock')
      : stock.kind === 'low'
        ? t('a11y.lowStock', { count: stock.count })
        : t('a11y.inStock');
  const out = stock.kind === 'out';

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={t('a11y.sizeOption', { size: label, status })}
      accessibilityState={{ selected, checked: selected }}
      onPress={() => onPress(size)}
      style={({ pressed }) => ({
        minHeight: theme.layout.minTouchTarget,
        minWidth: theme.layout.minTouchTarget,
        paddingHorizontal: theme.space[4],
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: theme.radius.pill,
        borderWidth: selected ? theme.borderWidth.focus : theme.borderWidth.hairline,
        borderColor: selected
          ? theme.colors.primaryStrong
          : out
            ? theme.colors.border
            : theme.colors.borderStrong,
        backgroundColor: selected ? theme.colors.primarySubtle : theme.colors.surfaceRaised,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text
        variant="label"
        color={out ? 'textTertiary' : selected ? 'primaryStrong' : 'textPrimary'}
        strikethrough={out}
      >
        {label}
      </Text>
    </Pressable>
  );
});
