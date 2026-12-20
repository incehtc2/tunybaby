import {
  addressSchema,
  emailSchema,
  estimatedDelivery,
  formatMoney,
  giftNoteSchema,
  installmentOptions,
  type Address,
} from '@tuny/domain';
import * as Crypto from 'expo-crypto';
import { Redirect, router, Stack } from 'expo-router';
import { Check, CreditCard, Truck } from '@/components/ui/icons';
import { useState, type ReactNode } from 'react';
import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  Checkbox,
  FilterChip,
  Input,
  Screen,
  Skeleton,
  Text,
  toast,
} from '@/components/ui';
import { useSession, useUserId } from '@/features/auth/session';
import { useZodForm } from '@/features/auth/use-zod-form';
import {
  placeOrder,
  PlaceOrderError,
  saveAddress,
  useAddresses,
  useCartQuote,
  type SavedAddress,
} from '@/features/cart/api';
import { ProvincePicker } from '@/features/cart/ProvincePicker';
import { useCart } from '@/features/cart/store';
import { useIsOnline } from '@/lib/network';
import { useTheme } from '@/theme/theme';

type Step = 1 | 2 | 3 | 4 | 5;

function Section({
  index,
  current,
  title,
  summary,
  onEdit,
  children,
}: {
  index: Step;
  current: Step;
  title: string;
  summary?: string;
  onEdit: () => void;
  children: ReactNode;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const done = index < current;
  const active = index === current;
  return (
    <View
      style={{
        borderRadius: theme.radius.card,
        borderWidth: active ? theme.borderWidth.strong : theme.borderWidth.hairline,
        borderColor: active ? theme.colors.primaryStrong : theme.colors.border,
        backgroundColor: theme.colors.surfaceRaised,
        padding: theme.space[4],
        gap: theme.space[3],
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: active, disabled: !done }}
        accessibilityLabel={`${title}, ${t('checkout.stepState', { index })}`}
        disabled={!done}
        onPress={onEdit}
        style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space[3] }}
      >
        <View
          style={{
            width: theme.control.checkbox,
            height: theme.control.checkbox,
            borderRadius: theme.radius.pill,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: done
              ? theme.colors.success
              : active
                ? theme.colors.primary
                : theme.colors.border,
          }}
        >
          {done ? (
            <Check
              size={theme.iconSize.sm}
              color={theme.colors.textInverse}
              strokeWidth={theme.iconStroke + 0.75}
            />
          ) : (
            <Text variant="overline" color={active ? 'onPrimary' : 'textSecondary'}>
              {index}
            </Text>
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="subheading">{title}</Text>
          {done && summary ? (
            <Text variant="caption" color="textSecondary" numberOfLines={2}>
              {summary}
            </Text>
          ) : null}
        </View>
        {done ? (
          <Text variant="label" color="primaryStrong">
            {t('checkout.edit')}
          </Text>
        ) : null}
      </Pressable>
      {active ? children : null}
    </View>
  );
}

const fmtDate = (d: Date) =>
  d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'short' });

/**
 * Ödeme (spec §5.8): tek sayfa, adımlar açılır-kapanır bölümler (accordion):
 * 1 İletişim · 2 Teslimat adresi · 3 Teslimat yöntemi · 4 Ödeme yöntemi · 5 Özet ve onay.
 */
export default function CheckoutScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const online = useIsOnline();
  const uid = useUserId();
  const session = useSession((s) => s.session);
  const { lines, couponCode, setPendingOrder, acceptPrices } = useCart();
  const quote = useCartQuote(lines, couponCode, online);
  const addresses = useAddresses(!!uid);

  const [step, setStep] = useState<Step>(1);
  const [guestEmail, setGuestEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [address, setAddress] = useState<Address | null>(null);
  const [selectedSavedId, setSelectedSavedId] = useState<string | null>(null);
  const [newAddressMode, setNewAddressMode] = useState(false);
  const [saveForLater, setSaveForLater] = useState(true);
  const [installments, setInstallments] = useState(1);
  const [isGift, setIsGift] = useState(false);
  const [giftNote, setGiftNote] = useState('');
  const [distanceSales, setDistanceSales] = useState(false);
  const [preInformation, setPreInformation] = useState(false);
  const [legalError, setLegalError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  // Çift tıklamaya karşı: bu ödeme oturumu boyunca tek anahtar (spec §5.8)
  const [idempotencyKey] = useState(() => Crypto.randomUUID());

  const form = useZodForm(addressSchema, {
    title: '',
    fullName: (session?.user.user_metadata?.full_name as string | undefined) ?? '',
    phone: '',
    city: '',
    district: '',
    addressLine: '',
  });

  const total = quote.data?.totals.grand_total ?? 0;
  const options = installmentOptions(total);
  const eta = estimatedDelivery();
  const saved = addresses.data ?? [];
  const showForm = !uid || newAddressMode || (addresses.isSuccess && saved.length === 0);

  if (!lines.length) return <Redirect href="/cart" />;

  const submitContact = () => {
    if (uid) return setStep(2);
    const r = emailSchema.safeParse(guestEmail);
    if (!r.success) return setEmailError(t(r.error.issues[0]!.message as 'validation.email'));
    setEmailError(undefined);
    setGuestEmail(r.data);
    setStep(2);
  };

  const submitAddress = form.handleSubmit(async (values) => {
    setAddress(values);
    if (uid && saveForLater && showForm) {
      try {
        await saveAddress(uid, values, saved.length === 0);
        void addresses.refetch();
      } catch {
        // Adres kaydı başarısız olsa da sipariş bu adresle devam eder.
      }
    }
    setStep(3);
  });

  const pickSaved = (a: SavedAddress) => {
    setSelectedSavedId(a.id);
    setAddress(a);
    setStep(3);
  };

  const submitOrder = async (expectedTotal = total) => {
    if (!distanceSales || !preInformation) {
      setLegalError(true);
      return;
    }
    const note = giftNoteSchema.safeParse(giftNote);
    if (!address || !note.success || submitting) return;
    setSubmitting(true);
    try {
      const o = await placeOrder({
        lines,
        address,
        idempotencyKey,
        expectedTotal,
        acceptTerms: true,
        guestEmail: uid ? null : guestEmail,
        coupon: couponCode,
        installments,
        isGift,
        giftNote: isGift ? note.data || null : null,
      });
      setPendingOrder({
        orderId: o.order_id,
        orderNo: o.order_no,
        accessToken: uid ? null : o.access_token,
        grandTotal: o.grand_total,
        installments,
      });
      router.replace('/payment');
    } catch (e) {
      const err = e instanceof PlaceOrderError ? e : new PlaceOrderError('unknown');
      if (err.code === 'price_changed' && err.serverTotal) {
        // Spec §17: fiyat farkı açıkça gösterilir, onay alınır.
        const fresh = await quote.refetch();
        Alert.alert(
          t('checkout.priceChangedTitle'),
          t('checkout.priceChangedBody', { total: formatMoney(err.serverTotal) }),
          [
            { text: t('common.cancel'), style: 'cancel' },
            {
              text: t('checkout.priceChangedConfirm'),
              onPress: () => {
                if (fresh.data) {
                  acceptPrices(
                    Object.fromEntries(
                      fresh.data.lines
                        .filter((l) => l.unit_price_kurus !== null)
                        .map((l) => [l.variant_id, l.unit_price_kurus!]),
                    ),
                  );
                }
                void submitOrder(err.serverTotal);
              },
            },
          ],
        );
      } else if (err.code === 'insufficient_stock') {
        toast(t('checkout.errors.insufficient_stock'));
        router.replace('/cart');
      } else {
        toast(t(`checkout.errors.${err.code as 'unknown'}`));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const addressSummary = address
    ? `${address.fullName}, ${address.district} / ${address.city}`
    : undefined;

  return (
    <Screen padded={false} edges={['left', 'right']}>
      <Stack.Screen options={{ title: t('checkout.title') }} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: theme.gutter,
          paddingBottom: theme.space[16] * 2 + insets.bottom,
          gap: theme.space[3],
        }}
      >
        {/* 1. İletişim */}
        <Section
          index={1}
          current={step}
          title={t('checkout.stepContact')}
          summary={uid ? (session?.user.email ?? '') : guestEmail}
          onEdit={() => setStep(1)}
        >
          {uid ? (
            <Text>{t('checkout.signedInAs', { email: session?.user.email ?? '' })}</Text>
          ) : (
            <>
              <Text variant="caption" color="textSecondary">
                {t('checkout.guestHint')}
              </Text>
              <Input
                label={t('checkout.guestEmail')}
                value={guestEmail}
                onChangeText={setGuestEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                error={emailError}
              />
              <Button
                label={t('checkout.signInInstead')}
                variant="ghost"
                size="sm"
                onPress={() => {
                  useSession.setState({ guest: false });
                  router.push('/sign-in');
                }}
              />
            </>
          )}
          <Button label={t('checkout.next')} fullWidth onPress={submitContact} />
        </Section>

        {/* 2. Adres */}
        <Section
          index={2}
          current={step}
          title={t('checkout.stepAddress')}
          summary={addressSummary}
          onEdit={() => setStep(2)}
        >
          {uid && addresses.isPending ? <Skeleton height={theme.space[16]} /> : null}
          {uid && saved.length > 0 && !newAddressMode ? (
            <View style={{ gap: theme.space[2] }} accessibilityRole="radiogroup">
              <Text variant="label">{t('checkout.savedAddresses')}</Text>
              {saved.map((a) => (
                <Pressable
                  key={a.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selectedSavedId === a.id }}
                  onPress={() => pickSaved(a)}
                  style={{
                    padding: theme.space[3],
                    borderRadius: theme.radius.card,
                    borderWidth: theme.borderWidth.strong,
                    borderColor:
                      selectedSavedId === a.id ? theme.colors.primaryStrong : theme.colors.border,
                    gap: theme.space[1],
                  }}
                >
                  <Text variant="bodyStrong">{a.title}</Text>
                  <Text variant="caption" color="textSecondary">
                    {`${a.fullName} · ${a.addressLine}, ${a.district} / ${a.city}`}
                  </Text>
                </Pressable>
              ))}
              <Button
                label={t('checkout.newAddress')}
                variant="secondary"
                onPress={() => setNewAddressMode(true)}
              />
            </View>
          ) : null}
          {showForm ? (
            <View style={{ gap: theme.space[4] }}>
              <Controller
                control={form.control}
                name="title"
                render={({ field }) => (
                  <Input
                    label={t('checkout.addressTitle')}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    error={form.errorText('title')}
                  />
                )}
              />
              <Controller
                control={form.control}
                name="fullName"
                render={({ field }) => (
                  <Input
                    label={t('checkout.fullName')}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    autoComplete="name"
                    error={form.errorText('fullName')}
                  />
                )}
              />
              <Controller
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <Input
                    label={t('checkout.phone')}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    keyboardType="phone-pad"
                    autoComplete="tel"
                    placeholder="05XX XXX XX XX"
                    error={form.errorText('phone')}
                  />
                )}
              />
              <Controller
                control={form.control}
                name="city"
                render={({ field }) => (
                  <ProvincePicker
                    value={field.value}
                    onChange={field.onChange}
                    error={form.errorText('city')}
                  />
                )}
              />
              <Controller
                control={form.control}
                name="district"
                render={({ field }) => (
                  <Input
                    label={t('checkout.district')}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    error={form.errorText('district')}
                  />
                )}
              />
              <Controller
                control={form.control}
                name="addressLine"
                render={({ field }) => (
                  <Input
                    label={t('checkout.addressLine')}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    multiline
                    autoComplete="street-address"
                    error={form.errorText('addressLine')}
                  />
                )}
              />
              {uid ? (
                <Checkbox
                  checked={saveForLater}
                  onChange={setSaveForLater}
                  label={t('checkout.saveAddress')}
                />
              ) : null}
              <Button
                label={t('checkout.next')}
                fullWidth
                loading={form.formState.isSubmitting}
                onPress={() => void submitAddress()}
              />
            </View>
          ) : null}
        </Section>

        {/* 3. Teslimat yöntemi */}
        <Section
          index={3}
          current={step}
          title={t('checkout.stepDelivery')}
          summary={t('checkout.standard')}
          onEdit={() => setStep(3)}
        >
          <View
            style={{ flexDirection: 'row', gap: theme.space[3], alignItems: 'center' }}
            accessibilityRole="radio"
            accessibilityState={{ checked: true }}
          >
            <Truck
              size={theme.iconSize.lg}
              color={theme.colors.primaryStrong}
              strokeWidth={theme.iconStroke}
            />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{t('checkout.standard')}</Text>
              <Text variant="caption" color="textSecondary">
                {t('checkout.standardEta', { from: fmtDate(eta.from), to: fmtDate(eta.to) })}
              </Text>
            </View>
            <Text variant="label" tabular>
              {quote.data?.totals.shipping
                ? formatMoney(quote.data.totals.shipping)
                : t('cart.shippingFree')}
            </Text>
          </View>
          <Button label={t('checkout.next')} fullWidth onPress={() => setStep(4)} />
        </Section>

        {/* 4. Ödeme yöntemi (ilk sürüm: kart + taksit, spec §18) */}
        <Section
          index={4}
          current={step}
          title={t('checkout.stepPayment')}
          summary={`${t('checkout.cardPayment')} · ${installments === 1 ? t('checkout.installmentSingle') : `${installments} ${t('checkout.installments').toLocaleLowerCase('tr-TR')}`}`}
          onEdit={() => setStep(4)}
        >
          <View style={{ flexDirection: 'row', gap: theme.space[3], alignItems: 'center' }}>
            <CreditCard
              size={theme.iconSize.lg}
              color={theme.colors.primaryStrong}
              strokeWidth={theme.iconStroke}
            />
            <Text variant="bodyStrong">{t('checkout.cardPayment')}</Text>
          </View>
          <Text variant="label">{t('checkout.installments')}</Text>
          <View style={{ gap: theme.space[2] }} accessibilityRole="radiogroup">
            {options.map((o) => (
              <FilterChip
                key={o.count}
                label={
                  o.count === 1
                    ? `${t('checkout.installmentSingle')} · ${formatMoney(o.totalKurus)}`
                    : t('checkout.installmentOption', {
                        count: o.count,
                        monthly: formatMoney(o.monthlyKurus),
                      })
                }
                selected={installments === o.count}
                onPress={() => setInstallments(o.count)}
              />
            ))}
          </View>
          <Text variant="caption" color="textTertiary">
            {t('checkout.otherMethodsSoon')}
          </Text>
          <Button label={t('checkout.next')} fullWidth onPress={() => setStep(5)} />
        </Section>

        {/* 5. Özet ve onay */}
        <Section
          index={5}
          current={step}
          title={t('checkout.stepSummary')}
          onEdit={() => setStep(5)}
        >
          <Text variant="label">
            {t('checkout.items', { count: lines.reduce((n, l) => n + l.qty, 0) })}
          </Text>
          {lines.map((l) => (
            <View
              key={l.variantId}
              style={{ flexDirection: 'row', justifyContent: 'space-between', gap: theme.space[3] }}
            >
              <Text variant="caption" style={{ flex: 1 }}>
                {`${l.qty} × ${l.name} (${l.colorName}, ${t(`size.${l.size}` as 'size.0-3m')})`}
              </Text>
              <Text variant="caption" tabular>
                {formatMoney(l.unitPriceKurus * l.qty)}
              </Text>
            </View>
          ))}
          {quote.data ? (
            <View
              style={{
                gap: theme.space[1],
                paddingTop: theme.space[2],
                borderTopWidth: theme.borderWidth.hairline,
                borderTopColor: theme.colors.border,
              }}
            >
              <Text
                variant="caption"
                color="textSecondary"
              >{`${t('cart.subtotal')}: ${formatMoney(quote.data.totals.subtotal)}`}</Text>
              {quote.data.totals.discount ? (
                <Text
                  variant="caption"
                  color="success"
                >{`${t('cart.discount')}: −${formatMoney(quote.data.totals.discount)}`}</Text>
              ) : null}
              <Text variant="caption" color="textSecondary">
                {`${t('cart.shipping')}: ${quote.data.totals.shipping ? formatMoney(quote.data.totals.shipping) : t('cart.shippingFree')}`}
              </Text>
              <Text
                variant="subheading"
                tabular
              >{`${t('cart.total')}: ${formatMoney(total)}`}</Text>
            </View>
          ) : null}

          {/* Hediye modu (spec §1.1) */}
          <Checkbox checked={isGift} onChange={setIsGift} label={t('checkout.gift')} />
          {isGift ? (
            <Input
              label={t('checkout.giftNote')}
              value={giftNote}
              onChangeText={setGiftNote}
              multiline
              maxLength={300}
            />
          ) : null}

          <Checkbox
            checked={preInformation}
            onChange={(v) => {
              setPreInformation(v);
              setLegalError(false);
            }}
            label={t('checkout.acceptPreInformation')}
            error={
              legalError && !preInformation ? t('validation.preInformationRequired') : undefined
            }
          >
            <Text
              variant="caption"
              color="primaryStrong"
              onPress={() =>
                router.push({ pathname: '/legal/[doc]', params: { doc: 'preInformation' } })
              }
            >
              {t('checkout.readDocument')}
            </Text>
          </Checkbox>
          <Checkbox
            checked={distanceSales}
            onChange={(v) => {
              setDistanceSales(v);
              setLegalError(false);
            }}
            label={t('checkout.acceptDistanceSales')}
            error={legalError && !distanceSales ? t('validation.distanceSalesRequired') : undefined}
          >
            <Text
              variant="caption"
              color="primaryStrong"
              onPress={() =>
                router.push({ pathname: '/legal/[doc]', params: { doc: 'distanceSales' } })
              }
            >
              {t('checkout.readDocument')}
            </Text>
          </Checkbox>
          <Text
            variant="caption"
            color="textSecondary"
            onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'kvkk' } })}
          >
            {t('checkout.kvkkNote')}
          </Text>
        </Section>
      </ScrollView>

      {step === 5 ? (
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            paddingHorizontal: theme.gutter,
            paddingTop: theme.space[3],
            paddingBottom: insets.bottom + theme.space[3],
            backgroundColor: theme.colors.background,
            borderTopWidth: theme.borderWidth.hairline,
            borderTopColor: theme.colors.border,
          }}
        >
          <Button
            label={
              online
                ? t('checkout.placeOrder', { total: formatMoney(total) })
                : t('cart.offlineCheckout')
            }
            size="lg"
            fullWidth
            // Çift tıklamaya karşı buton kilitlenir (spec §5.8)
            loading={submitting}
            disabled={!online || !quote.data}
            onPress={() => void submitOrder()}
          />
        </View>
      ) : null}
    </Screen>
  );
}
