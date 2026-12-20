import { recommendSize, SIZE_CHART, type SizeCode, type SizeRecommendation } from '@tuny/domain';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { BottomSheet, Button, FilterChip, Input, Text } from '@/components/ui';
import { useTheme } from '@/theme/theme';

const fmt = (n: number) => n.toLocaleString('tr-TR', { maximumFractionDigits: 1 });

/**
 * "Bedenini bul" (spec §1.1, §5.5): beden tablosu (yaş, boy, kilo) ve boy/kilo ile öneri aracı.
 * Öneri yönlendiricidir; sonuç her zaman bu notla gösterilir.
 */
export function SizeFinderSheet({
  visible,
  onClose,
  available,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  /** Bu üründe bulunan bedenler; öneri listede yoksa "seç" butonu gizlenir. */
  available: SizeCode[];
  onSelect: (size: SizeCode) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [tab, setTab] = useState<'chart' | 'finder'>('chart');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [result, setResult] = useState<SizeRecommendation | null>(null);
  const [invalid, setInvalid] = useState(false);

  const num = (s: string) => {
    const n = Number(s.replace(',', '.'));
    return Number.isFinite(n) && n > 0 ? n : null;
  };

  const recommend = () => {
    const r = recommendSize({ heightCm: num(height), weightKg: num(weight) });
    setInvalid(!r);
    setResult(r);
  };

  const cell = { flex: 1, paddingVertical: theme.space[2] } as const;

  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('sizeFinder.title')}>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: theme.space[2] }}>
        <FilterChip
          label={t('sizeFinder.tabChart')}
          selected={tab === 'chart'}
          onPress={() => setTab('chart')}
        />
        <FilterChip
          label={t('sizeFinder.tabFinder')}
          selected={tab === 'finder'}
          onPress={() => setTab('finder')}
        />
      </View>

      {tab === 'chart' ? (
        <View>
          <View
            style={{
              flexDirection: 'row',
              borderBottomWidth: theme.borderWidth.strong,
              borderBottomColor: theme.colors.borderStrong,
            }}
          >
            <Text variant="label" style={cell}>
              {t('sizeFinder.colSize')}
            </Text>
            <Text variant="label" style={cell}>
              {t('sizeFinder.colHeight')}
            </Text>
            <Text variant="label" style={cell}>
              {t('sizeFinder.colWeight')}
            </Text>
          </View>
          {SIZE_CHART.map((s) => (
            <View
              key={s.code}
              accessible
              accessibilityLabel={`${t(s.labelKey)}: ${s.heightCm.min}–${s.heightCm.max} cm, ${fmt(s.weightKg.min)}–${fmt(s.weightKg.max)} kg`}
              style={{
                flexDirection: 'row',
                borderBottomWidth: theme.borderWidth.hairline,
                borderBottomColor: theme.colors.border,
                opacity: available.includes(s.code) ? 1 : 0.55,
              }}
            >
              <Text style={cell}>{t(s.labelKey)}</Text>
              <Text style={cell} tabular>
                {s.heightCm.min}–{s.heightCm.max}
              </Text>
              <Text style={cell} tabular>
                {fmt(s.weightKg.min)}–{fmt(s.weightKg.max)}
              </Text>
            </View>
          ))}
        </View>
      ) : (
        <View style={{ gap: theme.space[4] }}>
          <Input
            label={t('sizeFinder.height')}
            value={height}
            onChangeText={setHeight}
            keyboardType="decimal-pad"
            maxLength={5}
          />
          <Input
            label={t('sizeFinder.weight')}
            value={weight}
            onChangeText={setWeight}
            keyboardType="decimal-pad"
            maxLength={5}
            error={invalid ? t('sizeFinder.invalid') : undefined}
          />
          <Button label={t('sizeFinder.recommend')} variant="secondary" onPress={recommend} />
          {result ? (
            <View
              accessibilityLiveRegion="polite"
              style={{
                gap: theme.space[2],
                padding: theme.space[4],
                borderRadius: theme.radius.card,
                backgroundColor: theme.colors.primarySubtle,
              }}
            >
              <Text variant="subheading" color="primaryStrong">
                {t('sizeFinder.result', { size: t(`size.${result.size}`) })}
              </Text>
              <Text variant="caption">{t(`sizeFinder.basis.${result.basis}`)}</Text>
              {available.includes(result.size) ? (
                <Button
                  label={t('sizeFinder.select')}
                  size="sm"
                  onPress={() => {
                    onSelect(result.size);
                    onClose();
                  }}
                />
              ) : null}
            </View>
          ) : null}
        </View>
      )}
      <Text variant="caption" color="textSecondary">
        {t('sizeFinder.disclaimer')}
      </Text>
    </BottomSheet>
  );
}
