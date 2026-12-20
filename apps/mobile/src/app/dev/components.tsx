import type { SizeCode } from '@tuny/domain';
import { ShoppingBag } from '@/components/ui/icons';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import {
  Badge,
  Button,
  Checkbox,
  Input,
  PriceTag,
  Screen,
  SizeChip,
  Skeleton,
  StateView,
  Stepper,
  Text,
  type StockState,
} from '@/components/ui';
import { useTheme } from '@/theme/theme';

/**
 * Bileşen vitrini (yalnızca geliştirme/staging). Tüm durumları tek ekranda görmek;
 * açık/koyu tema ve büyük yazı boyutunda elle kontrol için (spec §14 manuel test).
 * Not: Bu ekrandaki örnek değerler demo amaçlıdır.
 */
const DEMO_SIZES: { size: SizeCode; stock: StockState }[] = [
  { size: '0-3m', stock: { kind: 'ok' } },
  { size: '3-6m', stock: { kind: 'low', count: 2 } },
  { size: '6-9m', stock: { kind: 'out' } },
  { size: '9-12m', stock: { kind: 'ok' } },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.space[3] }}>
      <Text variant="overline" color="textSecondary">
        {title}
      </Text>
      {children}
    </View>
  );
}

export default function ComponentShowcase() {
  const theme = useTheme();
  const { t } = useTranslation();
  const [size, setSize] = useState<SizeCode>('0-3m');
  const [qty, setQty] = useState(1);
  const [checked, setChecked] = useState(false);

  return (
    <Screen scroll edges={['bottom', 'left', 'right']}>
      <Text variant="title">{t('devShowcase.title')}</Text>

      <Section title="Text">
        <Text variant="display">Display 34</Text>
        <Text variant="heading">Heading 22</Text>
        <Text>Organik pamuktan, yumuşak dokulu body. Her gün için.</Text>
        <Text variant="caption" color="textSecondary">
          Caption · ş ğ ı İ ö ü ç
        </Text>
      </Section>

      <Section title="Button">
        <Button label="Sepete ekle" icon={ShoppingBag} haptic fullWidth />
        <Button label="İkincil" variant="secondary" />
        <Button label="Hayalet" variant="ghost" />
        <Button label="Sil" variant="destructive" />
        <Button label="Yükleniyor" loading />
        <Button label="Devre dışı" disabled />
      </Section>

      <Section title="Input">
        <Input label="E-posta" placeholder="ornek@eposta.com" helper="Sipariş bildirimleri için" />
        <Input label="Şifre" secureToggle error="Şifre en az 8 karakter olmalı." />
      </Section>

      <Section title="Checkbox">
        <Checkbox
          checked={checked}
          onChange={setChecked}
          label="Ticari elektronik ileti onayı (isteğe bağlı)"
        />
      </Section>

      <Section title="Badge">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] }}>
          <Badge label={t('badge.new')} tone="brand" />
          <Badge label={t('badge.sale', { percent: 16 })} tone="sale" />
          <Badge label={t('badge.lowStock', { count: 2 })} tone="warning" />
          <Badge label={t('badge.soldOut')} tone="muted" />
          <Badge label={t('common.demo')} />
        </View>
      </Section>

      <Section title="PriceTag">
        <PriceTag price={34990} />
        <PriceTag price={74990} compareAt={89990} size="lg" showPercent />
      </Section>

      <Section title="SizeChip">
        <View
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] }}
          accessibilityRole="radiogroup"
        >
          {DEMO_SIZES.map((s) => (
            <SizeChip
              key={s.size}
              size={s.size}
              stock={s.stock}
              selected={size === s.size}
              onPress={setSize}
            />
          ))}
        </View>
      </Section>

      <Section title="Stepper">
        <Stepper value={qty} onChange={setQty} max={3} />
      </Section>

      <Section title="Skeleton">
        <View style={{ flexDirection: 'row', gap: theme.space[3] }}>
          <View style={{ flex: 1, gap: theme.space[2] }}>
            <Skeleton aspectRatio={theme.layout.productImageAspect} radius="card" />
            <Skeleton height={theme.space[4]} width="80%" />
            <Skeleton height={theme.space[4]} width="40%" />
          </View>
          <View style={{ flex: 1, gap: theme.space[2] }}>
            <Skeleton aspectRatio={theme.layout.productImageAspect} radius="card" />
            <Skeleton height={theme.space[4]} width="70%" />
            <Skeleton height={theme.space[4]} width="50%" />
          </View>
        </View>
      </Section>

      <Section title="StateView">
        <StateView kind="error" onAction={() => undefined} />
        <StateView kind="offline" onAction={() => undefined} />
      </Section>
    </Screen>
  );
}
