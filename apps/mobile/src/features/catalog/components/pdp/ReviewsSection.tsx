import type { SizeCode } from '@tuny/domain';
import { BadgeCheck } from '@/components/ui/icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { FilterChip, RatingStars, Skeleton, Text } from '@/components/ui';
import { useTheme } from '@/theme/theme';
import { useReviews, useReviewStats } from '../../product-api';

/**
 * Yorumlar (spec §5.5): ortalama + dağılım çubukları, doğrulanmış satın alma rozeti,
 * çocuğun boy/kilosu ve aldığı beden (spec §1.1), bedene göre filtre.
 */
export function ReviewsSection({ productId, sizes }: { productId: string; sizes: SizeCode[] }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [size, setSize] = useState<SizeCode | null>(null);
  const stats = useReviewStats(productId);
  const reviews = useReviews(productId, size);
  const s = stats.data;

  if (stats.isPending) return <Skeleton height={theme.space[16]} radius="card" />;

  return (
    <View style={{ gap: theme.space[4] }}>
      <Text variant="subheading">{t('product.reviews')}</Text>
      {!s?.count ? (
        <Text color="textSecondary">{t('product.noReviews')}</Text>
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: theme.space[5], alignItems: 'center' }}>
            <View style={{ alignItems: 'center', gap: theme.space[1] }}>
              <Text variant="display" tabular>
                {s.avg.toLocaleString('tr-TR', {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}
              </Text>
              <RatingStars rating={s.avg} />
              <Text variant="caption" color="textSecondary">
                {t('product.reviewCount', { count: s.count })}
              </Text>
            </View>
            <View style={{ flex: 1, gap: theme.space[1] }}>
              {s.distribution.map((n, i) => {
                const stars = 5 - i;
                return (
                  <View
                    key={stars}
                    accessible
                    accessibilityLabel={t('product.starsRow', { stars, count: n })}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space[2] }}
                  >
                    <Text variant="caption" tabular style={{ width: theme.space[3] }}>
                      {stars}
                    </Text>
                    <View
                      style={{
                        flex: 1,
                        height: theme.control.progressHeight,
                        borderRadius: theme.radius.pill,
                        backgroundColor: theme.colors.border,
                        overflow: 'hidden',
                      }}
                    >
                      <View
                        style={{
                          width: `${(n / s.count) * 100}%`,
                          height: '100%',
                          backgroundColor: theme.colors.warning,
                        }}
                      />
                    </View>
                    <Text
                      variant="caption"
                      color="textSecondary"
                      tabular
                      style={{ width: theme.space[6] }}
                    >
                      {n}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: theme.space[2] }}
          >
            <FilterChip
              label={t('product.allSizes')}
              selected={size === null}
              onPress={() => setSize(null)}
            />
            {sizes.map((sz) => (
              <FilterChip
                key={sz}
                label={t(`size.${sz}`)}
                selected={size === sz}
                onPress={() => setSize(sz)}
              />
            ))}
          </ScrollView>

          {(reviews.data ?? []).map((r) => (
            <View
              key={r.id}
              style={{
                gap: theme.space[2],
                paddingBottom: theme.space[4],
                borderBottomWidth: theme.borderWidth.hairline,
                borderBottomColor: theme.colors.border,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <RatingStars rating={r.rating} />
                <Text variant="caption" color="textTertiary">
                  {new Date(r.createdAt).toLocaleDateString('tr-TR', {
                    day: 'numeric',
                    month: 'long',
                  })}
                </Text>
              </View>
              {r.title ? <Text variant="bodyStrong">{r.title}</Text> : null}
              {r.body ? <Text variant="caption">{r.body}</Text> : null}
              {r.childHeightCm && r.childWeightKg && r.size ? (
                <Text variant="caption" color="textSecondary">
                  {t('product.reviewChild', {
                    height: r.childHeightCm,
                    weight: r.childWeightKg.toLocaleString('tr-TR'),
                    size: t(`size.${r.size}`),
                  })}
                  {r.fit ? ` · ${t(`product.fitFeedback.${r.fit}`)}` : ''}
                </Text>
              ) : null}
              {r.verified ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space[1] }}>
                  <BadgeCheck
                    size={theme.iconSize.sm}
                    color={theme.colors.success}
                    strokeWidth={theme.iconStroke}
                  />
                  <Text variant="caption" color="success">
                    {t('product.verified')}
                  </Text>
                </View>
              ) : null}
            </View>
          ))}
        </>
      )}
    </View>
  );
}
