import {
  formatMoney,
  refundAmount,
  RETURN_REASONS,
  returnRequestSchema,
  type ReturnReason,
} from '@tuny/domain';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Camera, CheckCircle2, X } from '@/components/ui/icons';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, ScrollView, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import {
  Button,
  Checkbox,
  FilterChip,
  IconButton,
  Input,
  Screen,
  Skeleton,
  StateView,
  Stepper,
  Text,
  toast,
} from '@/components/ui';
import { useUserId } from '@/features/auth/session';
import {
  requestReturn,
  ReturnError,
  uploadReturnPhoto,
  useOrderDetail,
} from '@/features/orders/api';
import { useTheme } from '@/theme/theme';

const MAX_PHOTOS = 4;

/**
 * İade / değişim talebi (spec §5.10): ürün seçimi → neden → fotoğraf (hasarlıda zorunlu) → onay.
 * Sonuçta iade kodu ve QR gösterilir; iade kargosu ücretsizdir (§18).
 */
export default function ReturnRequestScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const uid = useUserId();
  const { id, token } = useLocalSearchParams<{ id: string; token?: string }>();
  const accessToken = token || null;
  const q = useOrderDetail(id, accessToken);
  const o = q.data;

  const [qty, setQty] = useState<Record<string, number>>({});
  const [reason, setReason] = useState<ReturnReason | null>(null);
  const [note, setNote] = useState('');
  const [photos, setPhotos] = useState<{ uri: string; path: string }[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ code: string; refund: number } | null>(null);

  const returnable = useMemo(() => (o?.items ?? []).filter((i) => i.qty - i.returned_qty > 0), [o]);
  const selected = returnable.filter((i) => (qty[i.id] ?? 0) > 0);
  const refund = refundAmount(
    selected.map((i) => ({ unitPriceKurus: i.unit_price, qty: qty[i.id]! })),
  );

  const addPhoto = async () => {
    if (!uid) return toast(t('returnFlow.photoLoginRequired'));
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.6,
      base64: true,
    });
    const asset = res.canceled ? null : res.assets[0];
    if (!asset?.base64) return;
    setUploading(true);
    try {
      const path = await uploadReturnPhoto(uid, asset.base64, asset.mimeType ?? 'image/jpeg');
      setPhotos((p) => [...p, { uri: asset.uri, path }]);
    } catch {
      toast(t('returnFlow.uploadFailed'));
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    setError(null);
    const parsed = returnRequestSchema.safeParse({
      items: selected.map((i) => ({ orderItemId: i.id, qty: qty[i.id]! })),
      reason: reason ?? undefined,
      note: note || undefined,
      photoUrls: photos.map((p) => p.path),
    });
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message ?? 'validation.required';
      setError(
        msg.startsWith('validation.') ? t(msg as 'validation.required') : t('validation.required'),
      );
      return;
    }
    setBusy(true);
    try {
      const r = await requestReturn({
        orderId: id,
        token: accessToken,
        items: parsed.data.items,
        reason: parsed.data.reason,
        note: parsed.data.note ?? null,
        photoUrls: parsed.data.photoUrls,
      });
      setResult({ code: r.returnCode, refund: r.refund });
      void q.refetch();
    } catch (e) {
      setError(t(`returnFlow.errors.${e instanceof ReturnError ? e.code : 'unknown'}`));
    } finally {
      setBusy(false);
    }
  };

  if (q.isPending)
    return (
      <Screen scroll>
        <Skeleton height={theme.space[16] * 3} radius="card" />
      </Screen>
    );
  if (!o)
    return (
      <Screen>
        <StateView kind="error" onAction={() => void q.refetch()} />
      </Screen>
    );

  if (result) {
    return (
      <Screen scroll edges={['left', 'right', 'bottom']}>
        <Stack.Screen options={{ title: t('returnFlow.title') }} />
        <View style={{ alignItems: 'center', gap: theme.space[4], paddingTop: theme.space[6] }}>
          <CheckCircle2
            size={theme.iconSize.hero}
            color={theme.colors.success}
            strokeWidth={theme.iconStroke}
          />
          <Text variant="title" align="center">
            {t('returnFlow.successTitle')}
          </Text>
          <Text color="textSecondary" align="center">
            {t('returnFlow.successBody')}
          </Text>
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={`${t('returnFlow.showCode')}: ${result.code}`}
            style={{
              padding: theme.space[4],
              borderRadius: theme.radius.card,
              backgroundColor: theme.colors.surfaceRaised,
            }}
          >
            <QRCode
              value={result.code}
              size={theme.space[16] * 3}
              color={theme.colors.textPrimary}
              backgroundColor={theme.colors.surfaceRaised}
            />
          </View>
          <Text variant="heading" selectable tabular>
            {result.code}
          </Text>
          <Text variant="caption">
            {t('orders.returnRefund', { amount: formatMoney(result.refund) })}
          </Text>
          <Text variant="caption" color="textSecondary" align="center">
            {t('orders.returnRefundInfo')}
          </Text>
          <Button label={t('returnFlow.done')} fullWidth onPress={() => router.back()} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen padded={false} keyboard edges={['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title: t('returnFlow.title') }} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: theme.gutter, gap: theme.space[6] }}
      >
        <View style={{ gap: theme.space[3] }}>
          <Text variant="subheading">{t('returnFlow.selectItems')}</Text>
          {returnable.map((i) => {
            const max = i.qty - i.returned_qty;
            const n = qty[i.id] ?? 0;
            return (
              <View
                key={i.id}
                style={{
                  gap: theme.space[2],
                  padding: theme.space[3],
                  borderRadius: theme.radius.card,
                  backgroundColor: theme.colors.surface,
                }}
              >
                <Checkbox
                  checked={n > 0}
                  onChange={(c) => setQty((s) => ({ ...s, [i.id]: c ? 1 : 0 }))}
                  label={`${i.name} · ${t('cart.lineMeta', { color: i.color, size: t(`size.${i.size}` as 'size.0-3m') })}`}
                />
                {n > 0 && max > 1 ? (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: theme.space[3],
                      paddingLeft: theme.space[8],
                    }}
                  >
                    <Text variant="caption">{t('returnFlow.qty')}</Text>
                    <Stepper
                      value={n}
                      max={max}
                      onChange={(v) => setQty((s) => ({ ...s, [i.id]: v }))}
                    />
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>

        <View style={{ gap: theme.space[3] }}>
          <Text variant="subheading">{t('returnFlow.reason')}</Text>
          <View
            accessibilityRole="radiogroup"
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] }}
          >
            {RETURN_REASONS.map((r) => (
              <FilterChip
                key={r}
                label={t(`returnFlow.reasons.${r}`)}
                selected={reason === r}
                onPress={() => setReason(r)}
              />
            ))}
          </View>
          {reason === 'size_mismatch' ? (
            <Text variant="caption" color="textSecondary">
              {t('returnFlow.exchangeNote')}
            </Text>
          ) : null}
        </View>

        {reason === 'damaged' || reason === 'wrong_item' ? (
          <View style={{ gap: theme.space[3] }}>
            <Text variant="subheading">{t('returnFlow.photos')}</Text>
            {reason === 'damaged' ? (
              <Text variant="caption" color="textSecondary">
                {t('returnFlow.photosRequired')}
              </Text>
            ) : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] }}>
              {photos.map((p) => (
                <View key={p.path}>
                  <Image
                    source={{ uri: p.uri }}
                    accessibilityIgnoresInvertColors
                    style={{
                      width: theme.space[16] + theme.space[4],
                      height: theme.space[16] + theme.space[4],
                      borderRadius: theme.radius.sm,
                    }}
                  />
                  <View
                    style={{ position: 'absolute', top: -theme.space[2], right: -theme.space[2] }}
                  >
                    <IconButton
                      icon={X}
                      label={t('returnFlow.removePhoto')}
                      surface="raised"
                      onPress={() => setPhotos((s) => s.filter((x) => x.path !== p.path))}
                    />
                  </View>
                </View>
              ))}
            </View>
            {photos.length < MAX_PHOTOS ? (
              <Button
                label={t('returnFlow.addPhoto')}
                icon={Camera}
                variant="secondary"
                loading={uploading}
                onPress={() => void addPhoto()}
              />
            ) : null}
          </View>
        ) : null}

        <Input
          label={t('returnFlow.note')}
          value={note}
          onChangeText={setNote}
          multiline
          maxLength={500}
        />

        {selected.length ? (
          <Text variant="bodyStrong" tabular>
            {t('returnFlow.refundPreview', { amount: formatMoney(refund) })}
          </Text>
        ) : null}
        {error ? (
          <Text variant="caption" color="error" accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
        <Button
          label={t('returnFlow.submit')}
          size="lg"
          fullWidth
          loading={busy}
          onPress={() => void submit()}
        />
      </ScrollView>
    </Screen>
  );
}
