'use client';

import { ActionForm, SubmitButton, useFieldError } from '@/components/forms';
import { Badge, inputClass, td, th } from '@/components/ui';
import { t } from '@/i18n';
import type { ActionState } from '@/lib/actions';

export interface StockRow {
  sku: string;
  product: string;
  productId: string;
  variant: string;
  qty: number;
}

function QtyInput({ row }: { row: StockRow }) {
  const error = useFieldError(`qty_${row.sku}`);
  return (
    <>
      <input type="hidden" name="sku" value={row.sku} />
      <input type="hidden" name={`orig_${row.sku}`} value={row.qty} />
      <input
        name={`qty_${row.sku}`}
        defaultValue={row.qty}
        inputMode="numeric"
        aria-label={`${t('stock.qty')} ${row.sku}`}
        aria-invalid={error ? true : undefined}
        title={error}
        className={`${inputClass} tabular w-24 px-2 py-1`}
      />
    </>
  );
}

export function StockTable({
  rows,
  threshold,
  action,
}: {
  rows: StockRow[];
  threshold: number;
  action: (s: ActionState, fd: FormData) => Promise<ActionState>;
}) {
  return (
    <ActionForm action={action}>
      <div className="overflow-x-auto rounded-card border border-line bg-raised">
        <table className="w-full min-w-[640px] text-sm">
          <caption className="sr-only">{t('stock.title')}</caption>
          <thead>
            <tr>
              <th className={th}>{t('stock.product')}</th>
              <th className={th}>{t('stock.variant')}</th>
              <th className={th}>{t('orders.sku')}</th>
              <th className={th}>{t('stock.qty')}</th>
              <th className={th}>{t('common.status')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.sku}>
                <td className={td}>
                  <a
                    href={`/products/${r.productId}`}
                    className="text-primary-strong hover:underline"
                  >
                    {r.product}
                  </a>
                </td>
                <td className={td}>{r.variant}</td>
                <td className={`${td} font-mono text-xs`}>{r.sku}</td>
                <td className={td}>
                  <QtyInput row={r} />
                </td>
                <td className={td}>
                  {r.qty === 0 ? (
                    <Badge tone="error">{t('stock.out')}</Badge>
                  ) : r.qty <= threshold ? (
                    <Badge tone="warning">{t('stock.low')}</Badge>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="sticky bottom-0 mt-4 bg-background py-3">
        <SubmitButton pendingLabel={t('common.saving')}>{t('stock.saveChanges')}</SubmitButton>
      </div>
    </ActionForm>
  );
}
