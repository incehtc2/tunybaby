import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CouponForm } from '@/components/CouponForm';
import { ActionForm, SubmitButton } from '@/components/forms';
import { Card, PageHeader } from '@/components/ui';
import { t } from '@/i18n';
import { requireSection } from '@/lib/auth';
import { kurusToInput, toLocalInput } from '@/lib/format';
import { deleteCoupon, saveCoupon } from '../actions';

export const metadata: Metadata = { title: t('coupons.title') };

export default async function CouponEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase } = await requireSection('coupons');
  const { data: c } = await supabase.from('coupons').select('*').eq('id', id).maybeSingle();
  if (!c) notFound();
  return (
    <>
      <PageHeader title={c.code} back={{ href: '/coupons', label: t('coupons.title') }} />
      <Card className="mb-6">
        <CouponForm
          action={saveCoupon}
          d={{
            id: c.id,
            code: c.code,
            type: c.type,
            value:
              c.type === 'percent'
                ? String(c.value)
                : c.type === 'fixed'
                  ? kurusToInput(c.value)
                  : '',
            min_order: c.min_order_kurus ? kurusToInput(c.min_order_kurus) : '',
            starts_at: toLocalInput(c.starts_at),
            ends_at: toLocalInput(c.ends_at),
            usage_limit: c.usage_limit?.toString() ?? '',
            per_user_limit: c.per_user_limit?.toString() ?? '',
            is_active: c.is_active,
          }}
        />
      </Card>
      <ActionForm action={deleteCoupon} confirmText={t('common.confirm')}>
        <input type="hidden" name="id" value={c.id} />
        <SubmitButton variant="danger">{t('common.delete')}</SubmitButton>
      </ActionForm>
    </>
  );
}
