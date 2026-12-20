import { Star } from '@/components/ui/icons';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useTheme } from '@/theme/theme';

/** Puan yıldızları. Ekran okuyucuya tek cümle: "5 üzerinden 4,5 puan". */
export const RatingStars = memo(function RatingStars({
  rating,
  size = 'sm',
}: {
  rating: number;
  size?: 'sm' | 'md';
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const px = size === 'sm' ? theme.iconSize.sm : theme.iconSize.md;
  const label = t('product.ratingLabel', {
    rating: rating.toLocaleString('tr-TR', { maximumFractionDigits: 1 }),
  });
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={{ flexDirection: 'row', gap: theme.space[0] }}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={px}
          strokeWidth={theme.iconStroke}
          color={theme.colors.warning}
          fill={rating >= i - 0.25 ? theme.colors.warning : 'transparent'}
        />
      ))}
    </View>
  );
});
