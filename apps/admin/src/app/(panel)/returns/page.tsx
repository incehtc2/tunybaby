import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, EmptyState, PageHeader, Table, td, th } from '@/components/ui';
import { t, tDynamic } from '@/i18n';
import { requireSection } from '@/lib/auth';
import { formatDateTime, formatMoney } from '@/lib/format';
import { returnTone } from '@/lib/status';

export const metadata: Metadata = { title: t('returns.title') };

const OPEN = ['requested', 'approved', 'in_transit', 'received'] as const;

export default async function ReturnsPage({
  searchParams,
}: {
  searchParams: Promise<{ all?: string }>;
}) {
  const { supabase } = await requireSection('returns');
  const showAll = (await searchParams).all === '1';
  let query = supabase
    .from('returns')
    .select(
      'id, status, reason, return_code, refund_kurus, requested_at, order_id, orders(order_no)',
    )
    .order('requested_at', { ascending: false })
    .limit(200);
  if (!showAll) query = query.in('status', OPEN);
  const { data, error } = await query;
  if (error) throw new Error(t('errors.generic'));

  return (
    <>
      <PageHeader
        title={t('returns.title')}
        actions={
          <nav className="flex gap-1 rounded-pill border border-line bg-raised p-1 text-sm">
            {[
              { href: '/returns', label: t('returns.open'), active: !showAll },
              { href: '/returns?all=1', label: t('common.all'), active: showAll },
            ].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={l.active ? 'true' : undefined}
                className={`rounded-pill px-3 py-1.5 ${l.active ? 'bg-primary font-semibold text-on-primary' : 'text-ink-2'}`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        }
      />
      {!data?.length ? (
        <EmptyState>{t('common.empty')}</EmptyState>
      ) : (
        <Table caption={t('returns.title')}>
          <thead>
            <tr>
              <th className={th}>{t('returns.returnCode')}</th>
              <th className={th}>{t('orders.orderNo')}</th>
              <th className={th}>{t('returns.reason')}</th>
              <th className={th}>{t('common.status')}</th>
              <th className={th}>{t('returns.requestedAt')}</th>
              <th className={`${th} text-right`}>{t('returns.refund')}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((r) => (
              <tr key={r.id} className="hover:bg-surface">
                <td className={`${td} font-mono text-xs`}>{r.return_code}</td>
                <td className={td}>
                  <Link
                    href={`/orders/${r.order_id}`}
                    className="font-semibold text-primary-strong hover:underline"
                  >
                    {r.orders?.order_no}
                  </Link>
                </td>
                <td className={td}>{tDynamic(`returnReason.${r.reason}`)}</td>
                <td className={td}>
                  <Badge tone={returnTone[r.status]}>{t(`returnStatus.${r.status}`)}</Badge>
                </td>
                <td className={`${td} text-ink-2`}>{formatDateTime(r.requested_at)}</td>
                <td className={`${td} tabular text-right`}>
                  {r.refund_kurus === null ? '—' : formatMoney(r.refund_kurus)}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  );
}
