import { colorDots, productBadges, type ProductBadge } from '@tuny/domain';
import { Heart } from '@/components/ui/icons';
import { memo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Badge, IconButton, PriceTag, Text, type BadgeTone } from '@/components/ui';
import type { ProductCard as Card } from '@/features/catalog/types';
import { useTheme } from '@/theme/theme';
import { ProductImage } from './ProductImage';

export interface ProductCardProps {
  card: Card;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onPress: (slug: string) => void;
  /** grid: iki sütun · list: tek sütun büyük · rail: yatay liste */
  layout?: 'grid' | 'list' | 'rail';
}

const badgeTone: Record<ProductBadge['kind'], BadgeTone> = {
  new: 'brand',
  sale: 'sale',
  lowStock: 'warning',
  soldOut: 'muted',
};

/**
 * Ürün kartı (spec §5.3): 3:4 görsel, en fazla iki satır ad, fiyat (indirimde eski fiyat çizili),
 * en fazla 4 renk noktası (+N), favori kalbi ve rozetler. Tükenen ürün gri gösterilir.
 * Liste performansı için memo'lu; geri çağrılar kimlikle değil slug/id ile çalışır (spec §16.10).
 */
export const ProductCard = memo(function ProductCard({
  card,
  isFavorite,
  onToggleFavorite,
  onPress,
  layout = 'grid',
}: ProductCardProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const badges = productBadges({
    priceKurus: card.price_kurus,
    compareAtKurus: card.compare_at_kurus,
    totalStock: card.total_stock,
    createdAt: card.created_at,
  });
  const soldOut = card.total_stock <= 0;
  const { visible, extra } = colorDots(card.colors);
  const firstColor = card.colors[0];
  const alt = card.image_alt ?? [card.name, firstColor?.name].filter(Boolean).join(', ');

  const badgeLabel = (b: ProductBadge) =>
    b.kind === 'new'
      ? t('badge.new')
      : b.kind === 'sale'
        ? t('badge.sale', { percent: b.percent })
        : b.kind === 'lowStock'
          ? t('badge.lowStock', { count: b.count })
          : t('badge.soldOut');

  const press = useCallback(() => onPress(card.slug), [onPress, card.slug]);
  const fav = useCallback(() => onToggleFavorite(card.id), [onToggleFavorite, card.id]);

  // Ekran okuyucu için tek özet; ayrıntılar görsel olarak gösterilir.
  const summary = [
    card.name,
    ...badges.map(badgeLabel),
    t('catalog.colorCount', { count: card.color_count }),
  ].join(', ');

  return (
    <View
      style={{ width: layout === 'rail' ? theme.space[16] * 2.5 : '100%', gap: theme.space[2] }}
    >
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={summary}
        onPress={press}
        style={{ gap: theme.space[2] }}
      >
        <View>
          <ProductImage
            url={card.image_url}
            blurhash={card.blurhash}
            alt={alt}
            artKind={card.art_kind}
            artColor={firstColor?.hex ?? ''}
            dimmed={soldOut}
            aspectRatio={layout === 'list' ? 4 / 5 : undefined}
          />
          {badges.length ? (
            <View
              style={{
                position: 'absolute',
                top: theme.space[2],
                left: theme.space[2],
                gap: theme.space[1],
              }}
            >
              {badges.map((b) => (
                <Badge key={b.kind} label={badgeLabel(b)} tone={badgeTone[b.kind]} />
              ))}
            </View>
          ) : null}
        </View>
        <View style={{ gap: theme.space[1], paddingRight: theme.space[1] }}>
          <Text variant={layout === 'list' ? 'bodyStrong' : 'caption'} numberOfLines={2}>
            {card.name}
          </Text>
          <PriceTag
            price={card.price_kurus}
            compareAt={card.compare_at_kurus}
            size={layout === 'list' ? 'lg' : 'sm'}
          />
          {visible.length > 1 || extra ? (
            <View
              importantForAccessibility="no-hide-descendants"
              style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space[1] }}
            >
              {visible.map((c) => (
                <View
                  key={c.id}
                  style={{
                    width: theme.space[3],
                    height: theme.space[3],
                    borderRadius: theme.radius.pill,
                    backgroundColor: c.hex,
                    borderWidth: theme.borderWidth.hairline,
                    borderColor: theme.colors.borderStrong,
                  }}
                />
              ))}
              {extra ? (
                <Text variant="caption" color="textSecondary">
                  {t('catalog.colorsMore', { count: extra })}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
      </Pressable>
      <View style={{ position: 'absolute', top: theme.space[1], right: theme.space[1] }}>
        <IconButton
          icon={Heart}
          label={isFavorite ? t('product.favoriteRemove') : t('product.favoriteAdd')}
          accessibilityState={{ selected: isFavorite }}
          color={isFavorite ? 'priceSale' : 'textPrimary'}
          filled={isFavorite}
          surface="raised"
          onPress={fav}
        />
      </View>
    </View>
  );
});
