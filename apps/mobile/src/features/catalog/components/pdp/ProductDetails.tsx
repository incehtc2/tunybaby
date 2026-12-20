import { AlertTriangle, BadgeCheck, RotateCcw, Truck } from '@/components/ui/icons';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Badge, Button, Text } from '@/components/ui';
import { useTheme } from '@/theme/theme';
import type { ProductDetail, ProductVariant } from '../../product-api';

function Row({ label, value }: { label: string; value: ReactNode }) {
  const theme = useTheme();
  return (
    <View
      accessible
      style={{
        flexDirection: 'row',
        gap: theme.space[4],
        paddingVertical: theme.space[2],
        borderBottomWidth: theme.borderWidth.hairline,
        borderBottomColor: theme.colors.border,
      }}
    >
      <Text variant="caption" color="textSecondary" style={{ width: '35%' }}>
        {label}
      </Text>
      <Text variant="caption" style={{ flex: 1 }}>
        {value}
      </Text>
    </View>
  );
}

const KNOWN_CARE = new Set([
  'wash_30',
  'wash_40',
  'wash_60',
  'hand_wash',
  'no_bleach',
  'tumble_low',
  'no_tumble',
  'iron_low',
  'no_iron',
  'dry_flat',
]);

/**
 * Açıklama, ürün bilgileri, bakım, düz serim ölçüsü, güvenlik uyarıları, kargo/iade şeridi,
 * test ve uygunluk belgeleri (spec §1.1, §5.5).
 */
export function ProductDetails({
  product,
  variant,
}: {
  product: ProductDetail;
  variant: ProductVariant | null;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const careCodes = product.careCodes.filter((c) => KNOWN_CARE.has(c));

  return (
    <View style={{ gap: theme.space[6] }}>
      {/* Kargo ve iade şeridi */}
      <View
        style={{
          gap: theme.space[2],
          padding: theme.space[4],
          borderRadius: theme.radius.card,
          backgroundColor: theme.colors.surface,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space[2] }}>
          <Truck
            size={theme.iconSize.md}
            color={theme.colors.primaryStrong}
            strokeWidth={theme.iconStroke}
          />
          <Text variant="caption">{t('product.shippingFree')}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space[2] }}>
          <RotateCcw
            size={theme.iconSize.md}
            color={theme.colors.primaryStrong}
            strokeWidth={theme.iconStroke}
          />
          <Text variant="caption">{t('product.returnsFree')}</Text>
        </View>
      </View>

      {/* İp/bağcık güvenlik uyarısı (spec §1.1) */}
      {product.hasCords || product.usageWarning ? (
        <View
          accessibilityRole="alert"
          style={{
            flexDirection: 'row',
            gap: theme.space[3],
            padding: theme.space[4],
            borderRadius: theme.radius.card,
            backgroundColor: theme.colors.warningBg,
          }}
        >
          <AlertTriangle
            size={theme.iconSize.md}
            color={theme.colors.warning}
            strokeWidth={theme.iconStroke}
          />
          <View style={{ flex: 1, gap: theme.space[1] }}>
            {product.hasCords ? (
              <Text variant="caption" color="warning">
                {t('product.cordWarning')}
              </Text>
            ) : null}
            {product.usageWarning ? (
              <Text variant="caption" color="warning">
                {`${t('product.usageWarning')}: ${product.usageWarning}`}
              </Text>
            ) : null}
          </View>
        </View>
      ) : null}

      <View style={{ gap: theme.space[2] }}>
        <Text variant="subheading">{t('product.description')}</Text>
        <Text>{product.description}</Text>
        {product.longDescription ? (
          <>
            {expanded ? <Text color="textSecondary">{product.longDescription}</Text> : null}
            <Button
              label={expanded ? t('product.readLess') : t('product.readMore')}
              variant="ghost"
              size="sm"
              accessibilityState={{ expanded }}
              onPress={() => setExpanded((e) => !e)}
            />
          </>
        ) : null}
      </View>

      <View style={{ gap: theme.space[1] }}>
        <Text variant="subheading">{t('product.details')}</Text>
        <Row label={t('product.fabric')} value={product.fabric} />
        <Row
          label={t('product.closure')}
          value={t(`catalog.closures.${product.closure as 'snap'}`)}
        />
        {product.fitType ? (
          <Row label={t('product.size')} value={t(`catalog.fit.${product.fitType as 'regular'}`)} />
        ) : null}
        {product.originCountry ? (
          <Row
            label={t('product.origin')}
            value={product.originCountry === 'TR' ? t('product.originTR') : product.originCountry}
          />
        ) : null}
        {product.modelInfo ? (
          <Row label={t('product.modelInfo')} value={product.modelInfo} />
        ) : null}
        {product.safetyTags.length ? (
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: theme.space[2],
              paddingTop: theme.space[2],
            }}
          >
            {product.safetyTags.map((tag) => (
              <Badge key={tag} label={t(`catalog.safety.${tag as 'organic'}`)} tone="success" />
            ))}
          </View>
        ) : null}
      </View>

      {/* Düz serim ölçüsü: model fotoğrafı beden bilgisi vermez (spec §1.1) */}
      {variant && (variant.chestCm || variant.lengthCm || variant.sleeveCm) ? (
        <View style={{ gap: theme.space[1] }}>
          <Text variant="subheading">
            {t('product.flatMeasure', { size: t(`size.${variant.size}`) })}
          </Text>
          {variant.chestCm ? (
            <Row label={t('product.chest')} value={t('product.cm', { value: variant.chestCm })} />
          ) : null}
          {variant.lengthCm ? (
            <Row label={t('product.length')} value={t('product.cm', { value: variant.lengthCm })} />
          ) : null}
          {variant.sleeveCm ? (
            <Row label={t('product.sleeve')} value={t('product.cm', { value: variant.sleeveCm })} />
          ) : null}
        </View>
      ) : null}

      {careCodes.length ? (
        <View style={{ gap: theme.space[2] }}>
          <Text variant="subheading">{t('product.care')}</Text>
          {/* TODO(spec): ISO 3758 bakım sembolleri için özel ikon seti (Lucide'de yok). Şimdilik metin. */}
          {careCodes.map((c) => (
            <Text key={c} variant="caption">
              {`• ${t(`product.careCodes.${c as 'wash_30'}`)}`}
            </Text>
          ))}
        </View>
      ) : null}

      {product.certificates.length ? (
        <View style={{ gap: theme.space[2] }}>
          <Text variant="subheading">{t('product.certificates')}</Text>
          {product.certificates.map((c) => (
            <View
              key={c.id}
              style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space[2] }}
            >
              <BadgeCheck
                size={theme.iconSize.md}
                color={theme.colors.success}
                strokeWidth={theme.iconStroke}
              />
              <View style={{ flex: 1 }}>
                <Text variant="caption">
                  {t(`product.certificateKinds.${c.kind as 'conformity'}`)}
                </Text>
                {c.isDemo ? (
                  <Text variant="caption" color="textTertiary">
                    {t('product.certificateDemo')}
                  </Text>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
