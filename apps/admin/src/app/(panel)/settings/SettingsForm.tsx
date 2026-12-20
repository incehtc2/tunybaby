'use client';

import { ActionForm, Field, SubmitButton } from '@/components/forms';
import { t } from '@/i18n';
import { kurusToInput } from '@/lib/format';
import { saveSettings } from './actions';

export function SettingsForm({
  s,
}: {
  s: {
    shipping_fee_kurus: number;
    free_shipping_threshold_kurus: number;
    return_window_days: number;
    low_stock_threshold: number;
  };
}) {
  return (
    <ActionForm action={saveSettings} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Field
          name="shipping_fee"
          label={t('settings.shippingFee')}
          inputMode="decimal"
          defaultValue={kurusToInput(s.shipping_fee_kurus)}
        />
        <Field
          name="free_shipping_threshold"
          label={t('settings.freeShipping')}
          inputMode="decimal"
          defaultValue={kurusToInput(s.free_shipping_threshold_kurus)}
        />
        <Field
          name="return_window_days"
          label={t('settings.returnWindow')}
          hint={t('settings.returnWindowHint')}
          type="number"
          min={14}
          max={60}
          defaultValue={String(s.return_window_days)}
        />
        <Field
          name="low_stock_threshold"
          label={t('settings.lowStock')}
          type="number"
          min={0}
          max={100}
          defaultValue={String(s.low_stock_threshold)}
        />
      </div>
      <SubmitButton pendingLabel={t('common.saving')}>{t('common.save')}</SubmitButton>
    </ActionForm>
  );
}
