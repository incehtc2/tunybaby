import { fitSummary, type FitCounts, type SizeCode, type SizeOption } from '@tuny/domain';
import { Ruler } from '@/components/ui/icons';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { SizeChip, Text } from '@/components/ui';
import { useTheme } from '@/theme/theme';
import type { ProductColor } from '../../product-api';

/** Renk seçimi (spec §5.5): renk noktası + ad, seçili renk belirgin çerçeveli. */
export const ColorPicker = memo(function ColorPicker({
  colors,
  selectedId,
  onSelect,
}: {
  colors: ProductColor[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const selected = colors.find((c) => c.id === selectedId);
  return (
    <View style={{ gap: theme.space[3] }}>
      <Text variant="label">{t('product.color', { name: selected?.name ?? '' })}</Text>
      <View
        accessibilityRole="radiogroup"
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] }}
      >
        {colors.map((c) => {
          const isSel = c.id === selectedId;
          return (
            <Pressable
              key={c.id}
              accessibilityRole="radio"
              accessibilityLabel={t('product.colorOption', { name: c.name })}
              accessibilityState={{ checked: isSel }}
              onPress={() => onSelect(c.id)}
              style={{
                width: theme.layout.minTouchTarget,
                height: theme.layout.minTouchTarget,
                borderRadius: theme.radius.pill,
                borderWidth: theme.borderWidth.focus,
                borderColor: isSel ? theme.colors.primaryStrong : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  width: theme.control.colorSwatch,
                  height: theme.control.colorSwatch,
                  borderRadius: theme.radius.pill,
                  backgroundColor: c.hex,
                  borderWidth: theme.borderWidth.hairline,
                  borderColor: theme.colors.borderStrong,
                }}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
});

/**
 * Beden seçimi (spec §5.5): tüm bedenler görünür; stoksuz olan çizili ama dokunulabilir.
 * "Bedenini bul" bağlantısı ve yorumlara dayalı kalıp özeti.
 */
export const SizePicker = memo(function SizePicker({
  options,
  selected,
  onSelect,
  onFindSize,
  fit,
  error,
}: {
  options: SizeOption[];
  selected: SizeCode | null;
  onSelect: (size: SizeCode) => void;
  onFindSize: () => void;
  fit: FitCounts | undefined;
  error: boolean;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const summary = fit ? fitSummary(fit) : null;
  return (
    <View style={{ gap: theme.space[3] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="label">{t('product.size')}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('product.findSize')}
          onPress={onFindSize}
          hitSlop={theme.space[3]}
          style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space[1] }}
        >
          <Ruler
            size={theme.iconSize.sm}
            color={theme.colors.primaryStrong}
            strokeWidth={theme.iconStroke}
          />
          <Text variant="label" color="primaryStrong">
            {t('product.findSize')}
          </Text>
        </Pressable>
      </View>
      <View
        accessibilityRole="radiogroup"
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] }}
      >
        {options.map((o) => (
          <SizeChip
            key={o.size}
            size={o.size}
            stock={o.stock}
            selected={selected === o.size}
            onPress={onSelect}
          />
        ))}
      </View>
      {error ? (
        <Text variant="caption" color="error" accessibilityRole="alert">
          {t('product.sizeRequired')}
        </Text>
      ) : null}
      {summary?.kind === 'dominant' ? (
        <Text variant="caption" color="textSecondary">
          {t('product.fitDominant', {
            percent: summary.percent,
            fit: t(`product.fitFeedback.${summary.fit}`),
          })}
        </Text>
      ) : null}
    </View>
  );
});
