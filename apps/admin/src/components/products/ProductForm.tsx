'use client';

import {
  CARE_CODES,
  CLOSURE_TYPES,
  FIT_TYPES,
  GENDERS,
  SAFETY_TAGS,
  WASH_TEMPS,
} from '@tuny/domain';
import { ActionForm, Checkbox, Field, SubmitButton } from '@/components/forms';
import { t, tDynamic } from '@/i18n';
import type { ActionState } from '@/lib/actions';
import { kurusToInput } from '@/lib/format';

export interface ProductDefaults {
  id?: string;
  name?: string;
  slug?: string;
  category_id?: string;
  price_kurus?: number;
  compare_at_kurus?: number | null;
  description?: string;
  long_description?: string | null;
  fabric_composition?: string;
  closure_type?: string;
  has_cords?: boolean;
  wash_temp_c?: number;
  care_codes?: string[];
  safety_tags?: string[];
  fit_type?: string | null;
  gender?: string;
  usage_warning?: string | null;
  origin_country?: string | null;
  model_info?: string | null;
  is_active?: boolean;
}

export function ProductForm({
  action,
  defaults = {},
  categories,
  submitLabel,
}: {
  action: (s: ActionState, fd: FormData) => Promise<ActionState>;
  defaults?: ProductDefaults;
  categories: { id: string; label: string }[];
  submitLabel: string;
}) {
  const p = defaults;
  return (
    <ActionForm action={action} className="space-y-6">
      {p.id && <input type="hidden" name="id" value={p.id} />}
      <div className="grid gap-4 md:grid-cols-2">
        <Field
          name="name"
          label={t('products.name')}
          defaultValue={p.name}
          required
          maxLength={80}
        />
        <Field
          name="slug"
          label={t('products.slug')}
          hint={t('products.slugHint')}
          defaultValue={p.slug}
          required
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
        />
        <Field
          name="category_id"
          label={t('products.category')}
          as="select"
          defaultValue={p.category_id ?? ''}
          required
        >
          <option value="" disabled>
            —
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </Field>
        <Field
          name="gender"
          label={t('products.gender')}
          as="select"
          defaultValue={p.gender ?? 'unisex'}
        >
          {GENDERS.map((g) => (
            <option key={g} value={g}>
              {t(`gender.${g}`)}
            </option>
          ))}
        </Field>
        <Field
          name="price"
          label={t('products.price')}
          inputMode="decimal"
          defaultValue={kurusToInput(p.price_kurus)}
          required
        />
        <Field
          name="compare_at"
          label={t('products.compareAt')}
          hint={t('products.compareAtHint')}
          optional={t('common.optional')}
          inputMode="decimal"
          defaultValue={kurusToInput(p.compare_at_kurus)}
        />
      </div>

      <Field
        name="description"
        label={t('products.description')}
        as="textarea"
        rows={2}
        defaultValue={p.description}
        required
        maxLength={500}
      />
      <Field
        name="long_description"
        label={t('products.longDescription')}
        as="textarea"
        rows={5}
        optional={t('common.optional')}
        defaultValue={p.long_description ?? ''}
        maxLength={5000}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Field
          name="fabric_composition"
          label={t('products.fabric')}
          defaultValue={p.fabric_composition}
          required
          maxLength={120}
        />
        <Field
          name="closure_type"
          label={t('products.closure')}
          as="select"
          defaultValue={p.closure_type ?? 'snap'}
        >
          {CLOSURE_TYPES.map((c) => (
            <option key={c} value={c}>
              {t(`closure.${c}`)}
            </option>
          ))}
        </Field>
        <Field
          name="fit_type"
          label={t('products.fit')}
          as="select"
          defaultValue={p.fit_type ?? ''}
        >
          <option value="">—</option>
          {FIT_TYPES.map((f) => (
            <option key={f} value={f}>
              {t(`fitType.${f}`)}
            </option>
          ))}
        </Field>
        <Field
          name="wash_temp_c"
          label={t('products.washTemp')}
          as="select"
          defaultValue={String(p.wash_temp_c ?? 30)}
        >
          {WASH_TEMPS.map((w) => (
            <option key={w} value={w}>
              {w}
            </option>
          ))}
        </Field>
        <Field
          name="origin_country"
          label={t('products.origin')}
          defaultValue={p.origin_country ?? 'TR'}
          maxLength={2}
          optional={t('common.optional')}
        />
        <Field
          name="model_info"
          label={t('products.modelInfo')}
          defaultValue={p.model_info ?? ''}
          maxLength={120}
          optional={t('common.optional')}
        />
      </div>
      <Field
        name="usage_warning"
        label={t('products.usageWarning')}
        defaultValue={p.usage_warning ?? ''}
        maxLength={300}
        optional={t('common.optional')}
      />

      <div className="grid gap-6 md:grid-cols-2">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">{t('products.careCodes')}</legend>
          <div className="grid grid-cols-2 gap-2">
            {CARE_CODES.map((c) => (
              <Checkbox
                key={c}
                name="care_codes"
                value={c}
                label={tDynamic(`careCode.${c}`)}
                defaultChecked={p.care_codes?.includes(c)}
              />
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-3">
          <legend className="mb-2 text-sm font-semibold">{t('products.safetyTags')}</legend>
          {SAFETY_TAGS.map((s) => (
            <Checkbox
              key={s}
              name="safety_tags"
              value={s}
              label={t(`safetyTag.${s}`)}
              defaultChecked={p.safety_tags?.includes(s)}
            />
          ))}
          <Checkbox name="has_cords" label={t('products.hasCords')} defaultChecked={p.has_cords} />
          <Checkbox
            name="is_active"
            label={t('products.publish')}
            hint={t('products.publishHint')}
            defaultChecked={p.is_active}
          />
        </fieldset>
      </div>

      <SubmitButton pendingLabel={t('common.saving')}>{submitLabel}</SubmitButton>
    </ActionForm>
  );
}
