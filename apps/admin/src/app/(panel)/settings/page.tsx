import type { Metadata } from 'next';
import { Card, PageHeader } from '@/components/ui';
import { t } from '@/i18n';
import { requireSection } from '@/lib/auth';
import { SettingsForm } from './SettingsForm';

export const metadata: Metadata = { title: t('settings.title') };

export default async function SettingsPage() {
  const { supabase } = await requireSection('settings');
  const { data: s, error } = await supabase
    .from('store_settings')
    .select(
      'shipping_fee_kurus, free_shipping_threshold_kurus, return_window_days, low_stock_threshold',
    )
    .single();
  if (error || !s) throw new Error(t('errors.generic'));
  return (
    <>
      <PageHeader title={t('settings.title')} description={t('settings.liveHint')} />
      <Card title={t('settings.store')}>
        <SettingsForm s={s} />
      </Card>
      {/* TODO(spec): §11 Ayarlar: ödeme yöntemleri, yasal metinler ve bildirim şablonları henüz panelde değil. */}
      <p className="mt-6 text-sm text-ink-3">{t('settings.todo')}</p>
    </>
  );
}
