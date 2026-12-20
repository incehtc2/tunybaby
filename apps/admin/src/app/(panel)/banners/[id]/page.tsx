import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BannerForm } from '@/components/BannerForm';
import { ActionForm, SubmitButton } from '@/components/forms';
import { Card, PageHeader } from '@/components/ui';
import { t } from '@/i18n';
import { requireSection } from '@/lib/auth';
import { toLocalInput } from '@/lib/format';
import { deleteBanner, saveBanner } from '../actions';

export const metadata: Metadata = { title: t('banners.title') };

export default async function BannerEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase } = await requireSection('banners');
  const { data: b } = await supabase.from('banners').select('*').eq('id', id).maybeSingle();
  if (!b) notFound();
  return (
    <>
      <PageHeader
        title={b.title ?? b.alt_text}
        back={{ href: '/banners', label: t('banners.title') }}
      />
      <Card className="mb-6">
        <BannerForm
          action={saveBanner}
          d={{ ...b, starts_at: toLocalInput(b.starts_at), ends_at: toLocalInput(b.ends_at) }}
        />
      </Card>
      <ActionForm action={deleteBanner} confirmText={t('common.confirm')}>
        <input type="hidden" name="id" value={b.id} />
        <SubmitButton variant="danger">{t('common.delete')}</SubmitButton>
      </ActionForm>
    </>
  );
}
