import type { Metadata } from 'next';
import Link from 'next/link';
import { CouponForm } from '@/components/CouponForm';
import { Badge, Card, EmptyState, PageHeader, Table, td, th } from '@/components/ui';
import { t } from '@/i18n';
import { requireSection } from '@/lib/auth';
import { formatDateTime, formatMoney } from '@/lib/format';
import { saveCoupon } from './actions';

export const metadata: Metadata = { title: t('coupons.title') };

export default async function CouponsPage() {
  const { supabase } = await requireSection('coupons');
  const { data } = await supabase.from('coupons').select('*').order('code');
  const valueText = (c: { type: string; value: number }) =>
    c.type === 'percent'
      ? `%${c.value}`
      : c.type === 'fixed'
        ? formatMoney(c.value)
        : t('coupons.types.free_shipping');

  return (
    <>
      <PageHeader title={t('coupons.title')} />
      <Card title={t('coupons.new')} className="mb-6">
        <CouponForm action={saveCoupon} />
      </Card>
      {!data?.length ? (
        <EmptyState>{t('common.empty')}</EmptyState>
      ) : (
        <Table caption={t('coupons.title')}>
          <thead>
            <tr>
              <th className={th}>{t('coupons.code')}</th>
              <th className={th}>{t('coupons.value')}</th>
              <th className={th}>{t('coupons.minOrder')}</th>
              <th className={th}>{t('coupons.used')}</th>
              <th className={th}>{t('common.endsAt')}</th>
              <th className={th}>{t('common.status')}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((c) => (
              <tr key={c.id} className="hover:bg-surface">
                <td className={td}>
                  <Link
                    href={`/coupons/${c.id}`}
                    className="font-mono font-semibold text-primary-strong hover:underline"
                  >
                    {c.code}
                  </Link>
                </td>
                <td className={td}>{valueText(c)}</td>
                <td className={`${td} tabular`}>
                  {c.min_order_kurus ? formatMoney(c.min_order_kurus) : '—'}
                </td>
                <td className={`${td} tabular`}>
                  {c.used_count} / {c.usage_limit ?? t('coupons.unlimited')}
                </td>
                <td className={`${td} text-ink-2`}>{formatDateTime(c.ends_at)}</td>
                <td className={td}>
                  <Badge tone={c.is_active ? 'success' : 'neutral'}>
                    {c.is_active ? t('common.active') : t('common.inactive')}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  );
}
