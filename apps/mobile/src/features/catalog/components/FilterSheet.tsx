import {
  CLOSURE_TYPES,
  COLOR_FAMILIES,
  COLOR_FAMILY_SWATCH,
  countActiveFilters,
  EMPTY_FILTERS,
  formatMoney,
  GENDERS,
  SAFETY_TAGS,
  SIZE_CODES,
  toggleInList,
  type CatalogFilters,
  type CatalogQuery,
} from '@tuny/domain';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { BottomSheet, Button, FilterChip, RangeSlider, Text } from '@/components/ui';
import { useDebouncedValue } from '@/lib/hooks';
import { useTheme } from '@/theme/theme';
import { useProductCount } from '../queries';

/** Fiyat kaydırıcısı sınırları (kuruş). TODO(spec): aralık katalogdan dinamik alınabilir. */
const PRICE_MIN = 0;
const PRICE_MAX = 200_000;
const PRICE_STEP = 5_000;

function Group({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.space[3] }} accessibilityRole="none">
      <Text variant="bodyStrong" accessibilityRole="header">
        {title}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] }}>
        {children}
      </View>
    </View>
  );
}

/**
 * Filtre alt sayfası (spec §5.3). Seçimler taslakta tutulur; sonuç sayısı butonda canlı güncellenir
 * ("Uygula (48 ürün)"), "Uygula" ile listeye yansır.
 */
export function FilterSheet({
  visible,
  onClose,
  query,
  onApply,
}: {
  visible: boolean;
  onClose: () => void;
  query: CatalogQuery;
  onApply: (filters: CatalogFilters) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [draft, setDraft] = useState<CatalogFilters>(query.filters);
  // Sayfa her açıldığında uygulanmış filtrelerden başlar (render sırasında durum ayarlama kalıbı).
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setDraft(query.filters);
  }

  const debounced = useDebouncedValue(draft, 300);
  const count = useProductCount({ ...query, filters: debounced }, visible);
  const low = draft.priceMin ?? PRICE_MIN;
  const high = draft.priceMax ?? PRICE_MAX;

  const footer = (
    <View style={{ flexDirection: 'row', gap: theme.space[3] }}>
      <Button
        label={t('catalog.clearFilters')}
        variant="secondary"
        disabled={countActiveFilters(draft) === 0}
        onPress={() => setDraft(EMPTY_FILTERS)}
      />
      <View style={{ flex: 1 }}>
        <Button
          label={
            count.data === undefined
              ? t('catalog.applyCounting')
              : t('catalog.apply', { count: count.data })
          }
          loading={count.isFetching && count.data === undefined}
          fullWidth
          onPress={() => {
            onApply(draft);
            onClose();
          }}
        />
      </View>
    </View>
  );

  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('catalog.filter')} footer={footer}>
      <Group title={t('catalog.filterGroups.sizes')}>
        {SIZE_CODES.map((s) => (
          <FilterChip
            key={s}
            label={t(`size.${s}`)}
            selected={draft.sizes.includes(s)}
            onPress={() => setDraft((d) => toggleInList(d, 'sizes', s))}
          />
        ))}
      </Group>

      <Group title={t('catalog.filterGroups.colors')}>
        {COLOR_FAMILIES.map((c) => (
          <FilterChip
            key={c}
            label={t(`catalog.colors.${c}`)}
            swatch={COLOR_FAMILY_SWATCH[c]}
            selected={draft.colors.includes(c)}
            onPress={() => setDraft((d) => toggleInList(d, 'colors', c))}
          />
        ))}
      </Group>

      <View style={{ gap: theme.space[2] }}>
        <Text variant="bodyStrong" accessibilityRole="header">
          {t('catalog.filterGroups.price')}
        </Text>
        <Text variant="caption" color="textSecondary" tabular>
          {t('catalog.priceRange', { min: formatMoney(low), max: formatMoney(high) })}
        </Text>
        <RangeSlider
          min={PRICE_MIN}
          max={PRICE_MAX}
          step={PRICE_STEP}
          low={low}
          high={high}
          lowLabel={t('catalog.priceMin')}
          highLabel={t('catalog.priceMax')}
          formatValue={formatMoney}
          onChange={(l, h) =>
            setDraft((d) => ({
              ...d,
              priceMin: l <= PRICE_MIN ? null : l,
              priceMax: h >= PRICE_MAX ? null : h,
            }))
          }
        />
      </View>

      <Group title={t('catalog.filterGroups.safety')}>
        {SAFETY_TAGS.map((s) => (
          <FilterChip
            key={s}
            label={t(`catalog.safety.${s}`)}
            selected={draft.safety.includes(s)}
            onPress={() => setDraft((d) => toggleInList(d, 'safety', s))}
          />
        ))}
      </Group>

      <Group title={t('catalog.filterGroups.closures')}>
        {CLOSURE_TYPES.map((c) => (
          <FilterChip
            key={c}
            label={t(`catalog.closures.${c}`)}
            selected={draft.closures.includes(c)}
            onPress={() => setDraft((d) => toggleInList(d, 'closures', c))}
          />
        ))}
      </Group>

      <Group title={t('catalog.filterGroups.genders')}>
        {GENDERS.map((g) => (
          <FilterChip
            key={g}
            label={t(`catalog.genders.${g}`)}
            selected={draft.genders.includes(g)}
            onPress={() => setDraft((d) => toggleInList(d, 'genders', g))}
          />
        ))}
      </Group>

      <Group title={t('catalog.filterGroups.other')}>
        <FilterChip
          label={t('catalog.onSale')}
          selected={draft.onSale}
          onPress={() => setDraft((d) => ({ ...d, onSale: !d.onSale }))}
        />
        <FilterChip
          label={t('catalog.inStock')}
          selected={draft.inStock}
          onPress={() => setDraft((d) => ({ ...d, inStock: !d.inStock }))}
        />
      </Group>
    </BottomSheet>
  );
}
