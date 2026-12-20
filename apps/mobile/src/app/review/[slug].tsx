import { reviewSchema, type SizeCode } from '@tuny/domain';
import { useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Star } from '@/components/ui/icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Button, FilterChip, Input, Screen, Text, toast } from '@/components/ui';
import { submitReview } from '@/features/orders/api';
import { useTheme } from '@/theme/theme';

type Fit = 'small' | 'true_to_size' | 'large';
const FITS: Fit[] = ['small', 'true_to_size', 'large'];

/**
 * Ürünü değerlendir (spec §1.1, §5.9): puan, kalıp geri bildirimi ve isteğe bağlı çocuk boyu/kilosu.
 * Yorum moderasyona düşer (spec §11); doğrulanmış satın alma sunucuda belirlenir.
 */
export default function ReviewScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { slug, size } = useLocalSearchParams<{ slug: string; size?: string }>();
  const [rating, setRating] = useState(0);
  const [fit, setFit] = useState<Fit>('true_to_size');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const num = (s: string) => {
    const n = Number(s.replace(',', '.'));
    return s.trim() && Number.isFinite(n) ? n : null;
  };

  const submit = async () => {
    const parsed = reviewSchema.safeParse({
      rating,
      title: title || undefined,
      body,
      fit,
      childHeightCm: num(height),
      childWeightKg: num(weight),
    });
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message ?? '';
      return setError(
        msg.startsWith('validation.') ? t(msg as 'validation.rating') : t('validation.required'),
      );
    }
    setError(null);
    setBusy(true);
    try {
      await submitReview({
        productSlug: slug,
        rating: parsed.data.rating,
        title: parsed.data.title ?? null,
        body: parsed.data.body,
        fit: parsed.data.fit,
        size: (size as SizeCode | undefined) ?? null,
        childHeightCm: parsed.data.childHeightCm,
        childWeightKg: parsed.data.childWeightKg,
      });
      void qc.invalidateQueries({ queryKey: ['orders'] });
      toast(t('reviewForm.success'));
      router.back();
    } catch (e) {
      setError(
        t(
          (e as Error).message === 'already_reviewed'
            ? 'reviewForm.errors.already_reviewed'
            : 'reviewForm.errors.unknown',
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll keyboard edges={['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title: t('reviewForm.title') }} />
      <View style={{ gap: theme.space[2] }}>
        <Text variant="subheading">{t('reviewForm.rating')}</Text>
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: theme.space[1] }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Pressable
              key={i}
              accessibilityRole="radio"
              accessibilityLabel={t('reviewForm.star', { count: i })}
              accessibilityState={{ checked: rating === i }}
              onPress={() => setRating(i)}
              style={{
                width: theme.layout.minTouchTarget,
                height: theme.layout.minTouchTarget,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Star
                size={theme.iconSize.xl}
                color={theme.colors.warning}
                fill={rating >= i ? theme.colors.warning : 'transparent'}
                strokeWidth={theme.iconStroke}
              />
            </Pressable>
          ))}
        </View>
      </View>

      <View style={{ gap: theme.space[2] }}>
        <Text variant="subheading">{t('reviewForm.fit')}</Text>
        <View
          accessibilityRole="radiogroup"
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] }}
        >
          {FITS.map((f) => (
            <FilterChip
              key={f}
              label={t(`product.fitFeedback.${f}`)}
              selected={fit === f}
              onPress={() => setFit(f)}
            />
          ))}
        </View>
      </View>

      <Input
        label={t('reviewForm.titleField')}
        value={title}
        onChangeText={setTitle}
        maxLength={80}
      />
      <Input
        label={t('reviewForm.body')}
        value={body}
        onChangeText={setBody}
        multiline
        maxLength={2000}
      />

      <View style={{ gap: theme.space[3] }}>
        <View style={{ flexDirection: 'row', gap: theme.space[3] }}>
          <View style={{ flex: 1 }}>
            <Input
              label={t('reviewForm.childHeight')}
              value={height}
              onChangeText={setHeight}
              keyboardType="decimal-pad"
              maxLength={5}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Input
              label={t('reviewForm.childWeight')}
              value={weight}
              onChangeText={setWeight}
              keyboardType="decimal-pad"
              maxLength={5}
            />
          </View>
        </View>
        <Text variant="caption" color="textSecondary">
          {t('reviewForm.childHint')}
        </Text>
      </View>

      {error ? (
        <Text variant="caption" color="error" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <Button
        label={t('reviewForm.submit')}
        size="lg"
        fullWidth
        loading={busy}
        onPress={() => void submit()}
      />
    </Screen>
  );
}
