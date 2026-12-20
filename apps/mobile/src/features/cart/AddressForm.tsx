import { addressSchema, type Address } from '@tuny/domain';
import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useZodForm } from '@/features/auth/use-zod-form';
import { useTheme } from '@/theme/theme';
import { ProvincePicker } from './ProvincePicker';

/** Adres formu (spec §5.8): il seçici, zorunlu cep telefonu. Adreslerim ekranında kullanılır. */
export function AddressForm({
  initialName,
  submitLabel,
  onSubmit,
}: {
  initialName?: string;
  submitLabel: string;
  onSubmit: (a: Address) => Promise<void>;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const form = useZodForm(addressSchema, {
    title: '',
    fullName: initialName ?? '',
    phone: '',
    city: '',
    district: '',
    addressLine: '',
  });
  const submit = form.handleSubmit(onSubmit);

  return (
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
      <Button
        label={submitLabel}
        fullWidth
        loading={form.formState.isSubmitting}
        onPress={() => void submit()}
      />
    </View>
  );
}
