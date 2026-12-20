import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Badge,
  buttonClass,
  EmptyState,
  inputClass,
  PageHeader,
  Pagination,
  Table,
  td,
  th,
} from '@/components/ui';
import { t } from '@/i18n';
import { requireSection } from '@/lib/auth';
import { formatDate, formatMoney } from '@/lib/format';
import { PAGE_SIZE, pageParam } from '@/lib/status';

export const metadata: Metadata = { title: t('customers.title') };

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { supabase } = await requireSection('customers');
  const sp = await searchParams;
  const q = (sp.q ?? '').trim().slice(0, 80);
  const page = pageParam(sp.page);
  const { data, error } = await supabase.rpc('admin_list_customers', {
    p_search: q || undefined,
    p_limit: PAGE_SIZE,
    p_offset: (page - 1) * PAGE_SIZE,
  });
  if (error) throw new Error(t('errors.generic'));
  const total = data?.[0]?.total_count ?? 0;
  const href = (p: number) =>
    `/customers?${new URLSearchParams({ ...(q ? { q } : {}), ...(p > 1 ? { page: String(p) } : {}) })}`;

  return (
    <>
      <PageHeader title={t('customers.title')} description={t('customers.piiNotice')} />
      <form className="mb-4 flex gap-2" role="search">
        <label htmlFor="q" className="sr-only">
          {t('common.search')}
        </label>
        <input
          id="q"
          name="q"
          defaultValue={q}
          placeholder={t('customers.searchPlaceholder')}
          className={`${inputClass} max-w-sm`}
        />
        <button className={buttonClass.secondary}>{t('common.search')}</button>
      </form>
      {!data?.length ? (
        <EmptyState>{t('common.empty')}</EmptyState>
      ) : (
        <Table caption={t('customers.title')}>
          <thead>
            <tr>
              <th className={th}>{t('customers.email')}</th>
              <th className={th}>{t('customers.joined')}</th>
              <th className={th}>{t('customers.kvkk')}</th>
              <th className={th}>{t('customers.marketing')}</th>
              <th className={`${th} text-right`}>{t('customers.orders')}</th>
              <th className={`${th} text-right`}>{t('customers.spent')}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((c) => (
              <tr key={c.id} className="hover:bg-surface">
                <td className={td}>
                  <Link
                    href={`/customers/${c.id}`}
                    className="font-semibold text-primary-strong hover:underline"
                  >
                    {c.email}
                  </Link>
                  {c.full_name && <span className="block text-xs text-ink-3">{c.full_name}</span>}
                </td>
                <td className={`${td} text-ink-2`}>{formatDate(c.created_at)}</td>
                <td className={td}>
                  <Badge tone={c.kvkk_accepted ? 'success' : 'warning'}>
                    {c.kvkk_accepted ? t('common.yes') : t('common.no')}
                  </Badge>
                </td>
                <td className={td}>
                  <Badge tone={c.marketing_consent ? 'success' : 'neutral'}>
                    {c.marketing_consent ? t('common.yes') : t('common.no')}
                  </Badge>
                </td>
                <td className={`${td} tabular text-right`}>{c.order_count}</td>
                <td className={`${td} tabular text-right`}>{formatMoney(c.total_spent_kurus)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <Pagination
        page={page}
        pageSize={PAGE_SIZE}
        total={total}
        hrefFor={href}
        labels={{
          previous: t('common.previous'),
          next: t('common.next'),
          page: t('common.page', { page }),
          total: t('common.total', { count: total }),
        }}
      />
    </>
  );
}
