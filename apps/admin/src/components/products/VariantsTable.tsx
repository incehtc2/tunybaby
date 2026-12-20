'use client';

import { ActionForm, SubmitButton, useFieldError } from '@/components/forms';
import { inputClass, td, th } from '@/components/ui';
import { t } from '@/i18n';
import type { ActionState } from '@/lib/actions';
import { kurusToInput } from '@/lib/format';

export interface VariantRow {
  id: string;
  sku: string;
  size: string;
  color: string;
  price_override_kurus: number | null;
  stock_qty: number;
  chest_cm: number | null;
  length_cm: number | null;
  sleeve_cm: number | null;
  is_active: boolean;
}

function Cell({
  name,
  label,
  defaultValue,
  inputMode,
  width = 'w-24',
}: {
  name: string;
  label: string;
  defaultValue: string;
  inputMode?: 'decimal' | 'numeric';
  width?: string;
}) {
  const error = useFieldError(name);
  return (
    <td className={td}>
      <input
        name={name}
        aria-label={label}
        defaultValue={defaultValue}
        inputMode={inputMode}
        aria-invalid={error ? true : undefined}
        title={error}
        className={`${inputClass} ${width} tabular px-2 py-1`}
      />
    </td>
  );
}

export function VariantsTable({
  productId,
  variants,
  action,
}: {
  productId: string;
  variants: VariantRow[];
  action: (s: ActionState, fd: FormData) => Promise<ActionState>;
}) {
  return (
    <ActionForm action={action}>
      <input type="hidden" name="product_id" value={productId} />
      <div className="overflow-x-auto rounded-card border border-line">
        <table className="w-full min-w-[900px] text-sm">
          <caption className="sr-only">{t('products.variants')}</caption>
          <thead>
            <tr>
              <th className={th}>{t('orders.sku')}</th>
              <th className={th}>{t('orders.color')}</th>
              <th className={th}>{t('orders.size')}</th>
              <th className={th}>{t('products.variantPrice')}</th>
              <th className={th}>{t('stock.qty')}</th>
              <th className={th}>{t('products.chest')}</th>
              <th className={th}>{t('products.length')}</th>
              <th className={th}>{t('products.sleeve')}</th>
              <th className={th}>{t('products.variantActive')}</th>
            </tr>
          </thead>
          <tbody>
            {variants.map((v) => {
              const label = `${v.color} ${v.size}`;
              return (
                <tr key={v.id}>
                  <td className={`${td} font-mono text-xs`}>
                    <input type="hidden" name="variant_ids" value={v.id} />
                    {v.sku}
                  </td>
                  <td className={td}>{v.color}</td>
                  <td className={td}>{v.size}</td>
                  <Cell
                    name={`price_${v.id}`}
                    label={`${t('products.variantPrice')} ${label}`}
                    defaultValue={kurusToInput(v.price_override_kurus)}
                    inputMode="decimal"
                  />
                  <Cell
                    name={`stock_${v.id}`}
                    label={`${t('stock.qty')} ${label}`}
                    defaultValue={String(v.stock_qty)}
                    inputMode="numeric"
                    width="w-20"
                  />
                  <Cell
                    name={`chest_${v.id}`}
                    label={`${t('products.chest')} ${label}`}
                    defaultValue={v.chest_cm?.toString() ?? ''}
                    inputMode="decimal"
                    width="w-20"
                  />
                  <Cell
                    name={`length_${v.id}`}
                    label={`${t('products.length')} ${label}`}
                    defaultValue={v.length_cm?.toString() ?? ''}
                    inputMode="decimal"
                    width="w-20"
                  />
                  <Cell
                    name={`sleeve_${v.id}`}
                    label={`${t('products.sleeve')} ${label}`}
                    defaultValue={v.sleeve_cm?.toString() ?? ''}
                    inputMode="decimal"
                    width="w-20"
                  />
                  <td className={td}>
                    <input
                      type="checkbox"
                      name={`active_${v.id}`}
                      aria-label={`${t('products.variantActive')} ${label}`}
                      defaultChecked={v.is_active}
                      className="size-4 accent-[var(--tb-primary-strong)]"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-4">
        <SubmitButton pendingLabel={t('common.saving')}>{t('common.save')}</SubmitButton>
      </div>
    </ActionForm>
  );
}
