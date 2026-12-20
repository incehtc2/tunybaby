import { canAccess, DASHBOARD_RANGES, parseDashboardRange } from '@tuny/domain';
import type { Metadata } from 'next';
import Link from 'next/link';
import { RevenueChart } from '@/components/charts/RevenueChart';
import { Card, PageHeader, Stat, Table, td, th } from '@/components/ui';
import { t } from '@/i18n';
import { requireSection } from '@/lib/auth';
import { formatDay, formatMoney, formatNumber, formatPercent } from '@/lib/format';

export const metadata: Metadata = { title: t('dashboard.title') };

interface Dashboard {
  revenue_kurus: number;
  order_count: number;
  avg_order_kurus: number;
  abandon_rate: number;
  abandoned_carts: number;
  failed_payments: number;
  daily: { day: string; revenue_kurus: number; order_count: number }[];
  top_products: {
    product_id: string | null;
    name: string;
    quantity: number;
    revenue_kurus: number;
  }[];
  todo: {
    orders_to_ship: number;
    open_returns: number;
    pending_reviews: number;
    low_stock_variants: number;
  };
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const { supabase, staff } = await requireSection('dashboard');
  const days = parseDashboardRange((await searchParams).days);
  const { data, error } = await supabase.rpc('admin_dashboard', { p_days: days });
  if (error || !data) throw new Error(t('errors.generic'));
  const d = data as unknown as Dashboard;

  const todos = [
    {
      key: 'ordersToShip',
      n: d.todo.orders_to_ship,
      href: '/orders?status=preparing',
      section: 'orders',
    },
    { key: 'openReturns', n: d.todo.open_returns, href: '/returns', section: 'returns' },
    { key: 'pendingReviews', n: d.todo.pending_reviews, href: '/reviews', section: 'reviews' },
    { key: 'lowStock', n: d.todo.low_stock_variants, href: '/stock?low=1', section: 'stock' },
  ] as const;

  return (
    <>
      <PageHeader
        title={t('dashboard.title')}
        actions={
          <div
            role="group"
            aria-label={t('common.filter')}
            className="flex gap-1 rounded-pill border border-line bg-raised p-1"
          >
            {DASHBOARD_RANGES.map((r) => (
              <Link
                key={r}
                href={`/?days=${r}`}
                aria-current={r === days ? 'true' : undefined}
                className={`rounded-pill px-3 py-1.5 text-sm ${
                  r === days
                    ? 'bg-primary font-semibold text-on-primary'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                {t('dashboard.range', { days: r })}
              </Link>
            ))}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label={t('dashboard.revenue')} value={formatMoney(d.revenue_kurus)} />
        <Stat label={t('dashboard.orders')} value={formatNumber(d.order_count)} />
        <Stat label={t('dashboard.avgOrder')} value={formatMoney(d.avg_order_kurus)} />
        <Stat
          label={t('dashboard.abandonRate')}
          value={formatPercent(d.abandon_rate)}
          hint={t('dashboard.abandonHint')}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card title={t('dashboard.dailyRevenue')}>
          <RevenueChart
            label={t('dashboard.chartLabel', { days })}
            data={d.daily.map((p) => ({
              label: formatDay(p.day),
              value: p.revenue_kurus,
              display: `${formatMoney(p.revenue_kurus)} · ${p.order_count} ${t('dashboard.orders').toLowerCase()}`,
            }))}
          />
          <details className="mt-3 text-sm text-ink-2">
            <summary className="cursor-pointer">{t('common.details')}</summary>
            <Table caption={t('dashboard.dailyRevenue')}>
              <thead>
                <tr>
                  <th className={th}>{t('common.date')}</th>
                  <th className={th}>{t('dashboard.revenue')}</th>
                  <th className={th}>{t('dashboard.orders')}</th>
                </tr>
              </thead>
              <tbody>
                {d.daily.map((p) => (
                  <tr key={p.day}>
                    <td className={td}>{formatDay(p.day)}</td>
                    <td className={`${td} tabular`}>{formatMoney(p.revenue_kurus)}</td>
                    <td className={`${td} tabular`}>{p.order_count}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </details>
        </Card>

        <Card title={t('dashboard.todo')}>
          <ul className="divide-y divide-line">
            {todos
              .filter((x) => canAccess(x.section, staff.roles))
              .map((x) => (
                <li key={x.key}>
                  <Link
                    href={x.href}
                    className="flex items-center justify-between py-3 hover:text-primary-strong"
                  >
                    <span>{t(`dashboard.${x.key}`)}</span>
                    <span
                      className={`tabular font-serif text-2xl ${x.n > 0 ? 'text-primary-strong' : 'text-ink-3'}`}
                    >
                      {x.n}
                    </span>
                  </Link>
                </li>
              ))}
            <li className="flex items-center justify-between py-3 text-ink-2">
              <span>{t('dashboard.failedPayments')}</span>
              <span className="tabular font-serif text-2xl text-ink-3">{d.failed_payments}</span>
            </li>
          </ul>
        </Card>
      </div>

      <Card title={t('dashboard.topProducts')} className="mt-6">
        {d.top_products.length === 0 ? (
          <p className="text-ink-2">{t('common.empty')}</p>
        ) : (
          <ol className="divide-y divide-line">
            {d.top_products.map((p, i) => (
              <li key={p.product_id ?? p.name} className="flex items-center gap-4 py-3">
                <span className="w-6 font-serif text-2xl text-accent">{i + 1}</span>
                <span className="flex-1">{p.name}</span>
                <span className="tabular text-sm text-ink-2">
                  {p.quantity} {t('dashboard.quantity').toLowerCase()}
                </span>
                <span className="tabular w-32 text-right font-semibold">
                  {formatMoney(p.revenue_kurus)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </>
  );
}
