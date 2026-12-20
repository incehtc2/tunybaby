import { formatMoney } from '@tuny/domain';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Badge,
  buttonClass,
  EmptyState,
  inputClass,
  LinkButton,
  PageHeader,
  Pagination,
  Table,
  td,
  th,
} from '@/components/ui';
import { t } from '@/i18n';
import { requireSection } from '@/lib/auth';
import { PAGE_SIZE, pageParam } from '@/lib/status';

export const metadata: Metadata = { title: t('products.title') };

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const { supabase } = await requireSection('products');
  const sp = await searchParams;
  const q = (sp.q ?? '').trim().slice(0, 60);
  const status = sp.status === 'active' || sp.status === 'draft' ? sp.status : null;
  const page = pageParam(sp.page);

  let query = supabase
    .from('products')
    .select(
      'id, name, slug, price_kurus, compare_at_kurus, is_active, categories(name_tr), product_variants(stock_qty)',
      {
        count: 'exact',
      },
    )
    .order('updated_at', { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (q)
    query = query.or(
      `name.ilike.%${q.replace(/[%,()]/g, '')}%,slug.ilike.%${q.replace(/[%,()]/g, '')}%`,
    );
  if (status) query = query.eq('is_active', status === 'active');
  const { data, count, error } = await query;
  if (error) throw new Error(t('errors.generic'));

  const href = (p: number) => {
    const u = new URLSearchParams();
    if (q) u.set('q', q);
    if (status) u.set('status', status);
    if (p > 1) u.set('page', String(p));
    return `/products${u.size ? `?${u}` : ''}`;
  };

  return (
    <>
      <PageHeader
        title={t('products.title')}
        actions={
          <>
            <LinkButton href="/products/import">{t('products.import')}</LinkButton>
            <a href="/products/export?file=products" className={buttonClass.secondary}>
              {t('products.export')}
            </a>
            <LinkButton href="/products/new" variant="primary">
              {t('products.new')}
            </LinkButton>
          </>
        }
      />
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <label htmlFor="q" className="sr-only">
          {t('common.search')}
        </label>
        <input
          id="q"
          name="q"
          defaultValue={q}
          placeholder={t('products.searchPlaceholder')}
          className={`${inputClass} max-w-xs`}
        />
        <label htmlFor="status" className="sr-only">
          {t('common.status')}
        </label>
        <select
          id="status"
          name="status"
          defaultValue={status ?? ''}
          className={`${inputClass} max-w-[12rem]`}
        >
          <option value="">{t('common.all')}</option>
          <option value="active">{t('common.active')}</option>
          <option value="draft">{t('common.inactive')}</option>
        </select>
        <button className={buttonClass.secondary}>{t('common.filter')}</button>
      </form>

      {!data?.length ? (
        <EmptyState>{t('common.empty')}</EmptyState>
      ) : (
        <Table caption={t('products.title')}>
          <thead>
            <tr>
              <th className={th}>{t('products.name')}</th>
              <th className={th}>{t('products.category')}</th>
              <th className={`${th} text-right`}>{t('products.price')}</th>
              <th className={`${th} text-right`}>{t('products.stockTotal')}</th>
              <th className={th}>{t('common.status')}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((p) => {
              const stock = p.product_variants.reduce((s, v) => s + v.stock_qty, 0);
              return (
                <tr key={p.id} className="hover:bg-surface">
                  <td className={td}>
                    <Link
                      href={`/products/${p.id}`}
                      className="font-semibold text-primary-strong hover:underline"
                    >
                      {p.name}
                    </Link>
                    <span className="block font-mono text-xs text-ink-3">{p.slug}</span>
                  </td>
                  <td className={`${td} text-ink-2`}>{p.categories?.name_tr}</td>
                  <td className={`${td} tabular text-right`}>
                    {formatMoney(p.price_kurus)}
                    {p.compare_at_kurus && (
                      <span className="block text-xs text-ink-3 line-through">
                        {formatMoney(p.compare_at_kurus)}
                      </span>
                    )}
                  </td>
                  <td className={`${td} tabular text-right`}>{stock}</td>
                  <td className={td}>
                    <Badge tone={p.is_active ? 'success' : 'neutral'}>
                      {p.is_active ? t('common.active') : t('common.inactive')}
                    </Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
      <Pagination
        page={page}
        pageSize={PAGE_SIZE}
        total={count ?? 0}
        hrefFor={href}
        labels={{
          previous: t('common.previous'),
          next: t('common.next'),
          page: t('common.page', { page }),
          total: t('common.total', { count: count ?? 0 }),
        }}
      />
    </>
  );
}
