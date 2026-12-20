import { SIZE_CODES } from '@tuny/domain';
import type { Metadata } from 'next';
import { ActionForm, SubmitButton } from '@/components/forms';
import { buttonClass, Card, EmptyState, inputClass, PageHeader } from '@/components/ui';
import { t } from '@/i18n';
import { requireSection } from '@/lib/auth';
import { saveStockTable, uploadStockCsv } from './actions';
import { StockTable } from './StockTable';

export const metadata: Metadata = { title: t('stock.title') };

export default async function StockPage({
  searchParams,
}: {
  searchParams: Promise<{ low?: string; q?: string }>;
}) {
  const { supabase } = await requireSection('stock');
  const sp = await searchParams;
  const lowOnly = sp.low === '1';
  const q = (sp.q ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 40);

  const { data: settings } = await supabase
    .from('store_settings')
    .select('low_stock_threshold')
    .single();
  const threshold = settings?.low_stock_threshold ?? 3;

  let query = supabase
    .from('product_variants')
    .select('sku, size, stock_qty, product_id, products(name), product_colors(name)')
    .eq('is_active', true)
    .order('stock_qty')
    .order('sku')
    .limit(500);
  if (lowOnly) query = query.lte('stock_qty', threshold);
  if (q) query = query.ilike('sku', `%${q}%`);
  const { data, error } = await query;
  if (error) throw new Error(t('errors.generic'));

  const rows = (data ?? [])
    .map((v) => ({
      sku: v.sku,
      product: v.products?.name ?? '',
      productId: v.product_id,
      variant: `${v.product_colors?.name ?? ''} · ${v.size}`,
      qty: v.stock_qty,
      sizeIdx: SIZE_CODES.indexOf(v.size),
    }))
    .sort(
      (a, b) => a.qty - b.qty || a.product.localeCompare(b.product, 'tr') || a.sizeIdx - b.sizeIdx,
    );

  return (
    <>
      <PageHeader
        title={t('stock.title')}
        description={t('stock.threshold', { n: threshold })}
        actions={
          <a href="/products/export?file=variants" className={buttonClass.secondary}>
            {t('stock.export')}
          </a>
        }
      />
      <form className="mb-4 flex flex-wrap items-center gap-3" role="search">
        <label htmlFor="q" className="sr-only">
          {t('common.search')}
        </label>
        <input
          id="q"
          name="q"
          defaultValue={q}
          placeholder={t('orders.sku')}
          className={`${inputClass} max-w-xs`}
        />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="low"
            value="1"
            defaultChecked={lowOnly}
            className="size-4 accent-[var(--tb-primary-strong)]"
          />
          {t('stock.lowOnly')}
        </label>
        <button className={buttonClass.secondary}>{t('common.filter')}</button>
      </form>

      {rows.length === 0 ? (
        <EmptyState>{t('common.empty')}</EmptyState>
      ) : (
        <StockTable rows={rows} threshold={threshold} action={saveStockTable} />
      )}

      <Card title={t('stock.bulk')} className="mt-8">
        <p className="mb-3 text-sm text-ink-2">{t('stock.bulkHint')}</p>
        <ActionForm
          action={uploadStockCsv}
          className="flex flex-wrap items-end gap-3"
          resetOnSuccess
        >
          <label htmlFor="stock-file" className="sr-only">
            {t('stock.bulk')}
          </label>
          <input
            id="stock-file"
            name="file"
            type="file"
            accept=".csv,text/csv"
            className={`${inputClass} max-w-sm`}
          />
          <SubmitButton pendingLabel={t('common.saving')}>{t('common.upload')}</SubmitButton>
        </ActionForm>
      </Card>
    </>
  );
}
