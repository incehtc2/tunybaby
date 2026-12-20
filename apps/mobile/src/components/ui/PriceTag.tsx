import { discountPercent, formatMoney } from '@tuny/domain';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useTheme } from '@/theme/theme';
import { Text } from './Text';

export interface PriceTagProps {
  /** Kuruş cinsinden fiyat. Yalnızca gösterim; nihai fiyat sunucuda hesaplanır (spec §3.2). */
  price: number;
  compareAt?: number | null;
  size?: 'sm' | 'lg';
  showPercent?: boolean;
}

/** Fiyat, indirimli fiyat ve üstü çizili eski fiyat; tabular rakamlarla (spec §6.3). */
export const PriceTag = memo(function PriceTag({
  price,
  compareAt,
  size = 'sm',
  showPercent,
}: PriceTagProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const percent = discountPercent(price, compareAt);
  const onSale = percent !== null;
  const label = onSale
    ? t('a11y.salePrice', { price: formatMoney(price), old: formatMoney(compareAt!) })
    : t('a11y.price', { price: formatMoney(price) });

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        alignItems: 'baseline',
        flexWrap: 'wrap',
        columnGap: theme.space[2],
      }}
    >
      <Text
        variant={size === 'lg' ? 'heading' : 'bodyStrong'}
        color={onSale ? 'priceSale' : 'price'}
        tabular
      >
        {formatMoney(price)}
      </Text>
      {onSale ? (
        <Text variant="caption" color="priceOld" tabular strikethrough>
          {formatMoney(compareAt!)}
        </Text>
      ) : null}
      {onSale && showPercent ? (
        <Text variant="label" color="priceSale">
          {t('badge.sale', { percent })}
        </Text>
      ) : null}
    </View>
  );
});
