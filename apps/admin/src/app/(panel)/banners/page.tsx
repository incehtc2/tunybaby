import type { Metadata } from 'next';
import Link from 'next/link';
import { BannerForm } from '@/components/BannerForm';
import { Badge, Card, EmptyState, PageHeader } from '@/components/ui';
import { t } from '@/i18n';
import { requireSection } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';
import { saveBanner } from './actions';

export const metadata: Metadata = { title: t('banners.title') };

function liveState(
  b: { is_active: boolean; starts_at: string | null; ends_at: string | null },
  now: number,
) {
  if (!b.is_active) return { tone: 'neutral' as const, label: t('common.inactive') };
  if (b.ends_at && Date.parse(b.ends_at) <= now)
    return { tone: 'error' as const, label: t('banners.expired') };
  if (b.starts_at && Date.parse(b.starts_at) > now)
    return { tone: 'info' as const, label: t('banners.scheduled') };
  return { tone: 'success' as const, label: t('banners.live') };
}

export default async function BannersPage() {
  const { supabase } = await requireSection('banners');
  const { data } = await supabase
    .from('banners')
    .select('*')
    .order('placement')
    .order('sort_order');
  // Sunucu bileşeni istek başına bir kez çalışır; "şimdi" yayın durumunu hesaplamak için alınır.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  return (
    <>
      <PageHeader title={t('banners.title')} />
      {!data?.length ? (
        <EmptyState>{t('common.empty')}</EmptyState>
      ) : (
        <ul className="mb-8 grid gap-4 md:grid-cols-2">
          {data.map((b) => {
            const s = liveState(b, now);
            return (
              <li key={b.id} className="overflow-hidden rounded-card border border-line bg-raised">
                <img
                  src={b.image_url}
                  alt={b.alt_text}
                  className="aspect-[16/7] w-full bg-surface object-cover"
                />
                <div className="p-4">
                  <div className="mb-1 flex items-center gap-2">
                    <Badge tone={s.tone}>{s.label}</Badge>
                    <span className="font-mono text-xs text-ink-3">
                      {b.placement} · #{b.sort_order}
                    </span>
                  </div>
                  <Link
                    href={`/banners/${b.id}`}
                    className="font-semibold text-primary-strong hover:underline"
                  >
                    {b.title ?? b.alt_text}
                  </Link>
                  <p className="text-xs text-ink-3">
                    {formatDateTime(b.starts_at)} → {formatDateTime(b.ends_at)}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Card title={t('banners.new')}>
        <BannerForm action={saveBanner} />
      </Card>
    </>
  );
}
