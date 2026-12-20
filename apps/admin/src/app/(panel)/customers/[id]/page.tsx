import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge, Card, PageHeader, Table, td, th } from '@/components/ui';
import { t, tDynamic } from '@/i18n';
import { requireSection } from '@/lib/auth';
import { formatDate, formatDateTime, formatMoney } from '@/lib/format';
import { orderTone } from '@/lib/status';

export const metadata: Metadata = { title: t('customers.title') };

interface Customer {
  email: string;
  full_name: string | null;
  created_at: string;
  kvkk_consent_at: string | null;
  marketing_consent: boolean;
  consents: { type: string; granted: boolean; at: string }[];
  orders: {
    id: string;
    order_no: string;
    status: string;
    grand_total_kurus: number;
    created_at: string;
  }[];
}

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, staff } = await requireSection('customers');
  const { data, error } = await supabase.rpc('admin_get_customer', { p_user_id: id });
  if (error?.message === 'customer_not_found') notFound();
  if (error || !data) throw new Error(t('errors.generic'));
  const c = data as unknown as Customer;
  const canSeeOrders = staff.roles.some((r) => r === 'admin' || r === 'support');

  return (
    <>
      <PageHeader
        title={c.full_name ?? c.email}
        description={c.email}
        back={{ href: '/customers', label: t('customers.title') }}
      />
      <p className="mb-6 text-xs text-ink-3">{t('customers.piiNotice')}</p>
      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card title={t('customers.orderHistory')}>
          {c.orders.length === 0 ? (
            <p className="text-ink-2">{t('common.empty')}</p>
          ) : (
            <Table caption={t('customers.orderHistory')}>
              <thead>
                <tr>
                  <th className={th}>{t('orders.orderNo')}</th>
                  <th className={th}>{t('common.date')}</th>
                  <th className={th}>{t('common.status')}</th>
                  <th className={`${th} text-right`}>{t('orders.total')}</th>
                </tr>
              </thead>
              <tbody>
                {c.orders.map((o) => (
                  <tr key={o.id}>
                    <td className={td}>
                      {canSeeOrders ? (
                        <Link
                          href={`/orders/${o.id}`}
                          className="font-semibold text-primary-strong hover:underline"
                        >
                          {o.order_no}
                        </Link>
                      ) : (
                        o.order_no
                      )}
                    </td>
                    <td className={`${td} text-ink-2`}>{formatDateTime(o.created_at)}</td>
                    <td className={td}>
                      <Badge tone={orderTone[o.status]}>
                        {tDynamic(`orderStatus.${o.status}`)}
                      </Badge>
                    </td>
                    <td className={`${td} tabular text-right`}>
                      {formatMoney(o.grand_total_kurus)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
        <Card title={t('customers.consents')}>
          <dl className="mb-4 space-y-1 text-sm">
            <div className="flex justify-between">
              <dt>{t('customers.joined')}</dt>
              <dd>{formatDate(c.created_at)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>{t('customers.kvkk')}</dt>
              <dd>{formatDate(c.kvkk_consent_at)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>{t('customers.marketing')}</dt>
              <dd>{c.marketing_consent ? t('common.yes') : t('common.no')}</dd>
            </div>
          </dl>
          <ol className="space-y-2 border-l-2 border-accent pl-4 text-sm">
            {c.consents.map((e, i) => (
              <li key={i}>
                <span className="font-semibold">
                  {tDynamic(`customers.consentTypes.${e.type}`)}
                </span>{' '}
                <Badge tone={e.granted ? 'success' : 'neutral'}>
                  {e.granted ? t('customers.granted') : t('customers.revoked')}
                </Badge>
                <span className="block text-xs text-ink-3">{formatDateTime(e.at)}</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </>
  );
}
