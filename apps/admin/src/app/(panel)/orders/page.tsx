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
import { formatDateTime, formatMoney } from '@/lib/format';
import { orderTone, PAGE_SIZE, pageParam, paymentTone } from '@/lib/status';

export const metadata: Metadata = { title: t('orders.title') };

const STATUSES = [
  'awaiting_payment',
  'preparing',
  'shipped',
  'delivered',
  'return_in_progress',
  'returned',
  'cancelled',
] as const;
type Status = (typeof STATUSES)[number];

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  const { supabase } = await requireSection('orders');
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status as Status) ? (sp.status as Status) : null;
  const q = (sp.q ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 20);
  const page = pageParam(sp.page);

  // Liste kişisel veri göstermez (e-posta/adres yalnızca detayda, denetim kaydıyla).
  let query = supabase
    .from('orders')
    .select('id, order_no, status, payment_status, grand_total_kurus, created_at, user_id', {
      count: 'exact',
    })
    .order('created_at', { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (status) query = query.eq('status', status);
  if (q) query = query.ilike('order_no', `%${q}%`);
  const { data: orders, count, error } = await query;
  if (error) throw new Error(t('errors.generic'));

  const href = (p: number) => {
    const u = new URLSearchParams();
    if (status) u.set('status', status);
    if (q) u.set('q', q);
    if (p > 1) u.set('page', String(p));
    const s = u.toString();
    return s ? `/orders?${s}` : '/orders';
  };

  return (
    <>
      <PageHeader title={t('orders.title')} />
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <label htmlFor="q" className="sr-only">
          {t('common.search')}
        </label>
        <input
          id="q"
          name="q"
          defaultValue={q}
          placeholder={t('orders.searchPlaceholder')}
          className={`${inputClass} max-w-xs`}
        />
        <label htmlFor="status" className="sr-only">
          {t('common.status')}
        </label>
        <select
          id="status"
          name="status"
          defaultValue={status ?? ''}
          className={`${inputClass} max-w-xs`}
        >
          <option value="">{t('common.all')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`orderStatus.${s}`)}
            </option>
          ))}
        </select>
        <button className={buttonClass.secondary}>{t('common.filter')}</button>
      </form>

      {!orders?.length ? (
        <EmptyState>{t('common.empty')}</EmptyState>
      ) : (
        <Table caption={t('orders.title')}>
          <thead>
            <tr>
              <th className={th}>{t('orders.orderNo')}</th>
              <th className={th}>{t('common.date')}</th>
              <th className={th}>{t('orders.customer')}</th>
              <th className={th}>{t('common.status')}</th>
              <th className={th}>{t('orders.payment')}</th>
              <th className={`${th} text-right`}>{t('orders.total')}</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-surface">
                <td className={td}>
                  <Link
                    href={`/orders/${o.id}`}
                    className="font-semibold text-primary-strong hover:underline"
                  >
                    {o.order_no}
                  </Link>
                </td>
                <td className={`${td} text-ink-2`}>{formatDateTime(o.created_at)}</td>
                <td className={`${td} text-ink-2`}>
                  {o.user_id ? t('orders.customer') : t('orders.guest')}
                </td>
                <td className={td}>
                  <Badge tone={orderTone[o.status]}>{t(`orderStatus.${o.status}`)}</Badge>
                </td>
                <td className={td}>
                  <Badge tone={paymentTone[o.payment_status]}>
                    {t(`paymentStatus.${o.payment_status}`)}
                  </Badge>
                </td>
                <td className={`${td} tabular text-right`}>{formatMoney(o.grand_total_kurus)}</td>
              </tr>
            ))}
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
