'use client';

import { ActionForm, Checkbox, Field, SubmitButton } from '@/components/forms';
import { t } from '@/i18n';
import type { ActionState } from '@/lib/actions';

export interface CouponDefaults {
  id?: string;
  code?: string;
  type?: string;
  value?: string;
  min_order?: string;
  starts_at?: string;
  ends_at?: string;
  usage_limit?: string;
  per_user_limit?: string;
  is_active?: boolean;
}

export function CouponForm({
  action,
  d = {},
}: {
  action: (s: ActionState, f: FormData) => Promise<ActionState>;
  d?: CouponDefaults;
}) {
  return (
    <ActionForm action={action} className="space-y-4">
      {d.id && <input type="hidden" name="id" value={d.id} />}
      <div className="grid gap-4 md:grid-cols-3">
        <Field
          name="code"
          label={t('coupons.code')}
          defaultValue={d.code}
          required
          maxLength={24}
          autoCapitalize="characters"
        />
        <Field name="type" label={t('coupons.type')} as="select" defaultValue={d.type ?? 'percent'}>
          {(['percent', 'fixed', 'free_shipping'] as const).map((x) => (
            <option key={x} value={x}>
              {t(`coupons.types.${x}`)}
            </option>
          ))}
        </Field>
        <Field
          name="value"
          label={t('coupons.value')}
          hint={t('coupons.valueHint')}
          defaultValue={d.value}
          inputMode="decimal"
        />
        <Field
          name="min_order"
          label={t('coupons.minOrder')}
          defaultValue={d.min_order}
          inputMode="decimal"
          optional={t('common.optional')}
        />
        <Field
          name="usage_limit"
          label={t('coupons.usageLimit')}
          defaultValue={d.usage_limit}
          inputMode="numeric"
          optional={t('common.optional')}
        />
        <Field
          name="per_user_limit"
          label={t('coupons.perUserLimit')}
          defaultValue={d.per_user_limit}
          inputMode="numeric"
          optional={t('common.optional')}
        />
        <Field
          name="starts_at"
          label={t('common.startsAt')}
          type="datetime-local"
          defaultValue={d.starts_at}
          optional={t('common.optional')}
        />
        <Field
          name="ends_at"
          label={t('common.endsAt')}
          type="datetime-local"
          defaultValue={d.ends_at}
          optional={t('common.optional')}
        />
      </div>
      <Checkbox name="is_active" label={t('common.active')} defaultChecked={d.is_active ?? true} />
      <SubmitButton pendingLabel={t('common.saving')}>{t('common.save')}</SubmitButton>
    </ActionForm>
  );
}
