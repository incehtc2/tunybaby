import type { Metadata } from 'next';
import Link from 'next/link';
import { CollectionForm } from '@/components/CollectionForm';
import { Badge, Card, EmptyState, PageHeader, Table, td, th } from '@/components/ui';
import { t } from '@/i18n';
import { requireSection } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';
import { saveCollection } from './actions';

export const metadata: Metadata = { title: t('collections.title') };

export default async function CollectionsPage() {
  const { supabase } = await requireSection('collections');
  const { data } = await supabase
    .from('collections')
    .select(
      'id, title, slug, is_active, starts_at, ends_at, sort_order, collection_products(count)',
    )
    .order('sort_order');
  return (
    <>
      <PageHeader title={t('collections.title')} />
      {!data?.length ? (
        <EmptyState>{t('common.empty')}</EmptyState>
      ) : (
        <Table caption={t('collections.title')}>
          <thead>
            <tr>
              <th className={th}>{t('collections.titleField')}</th>
              <th className={th}>{t('collections.products')}</th>
              <th className={th}>{t('common.startsAt')}</th>
              <th className={th}>{t('common.endsAt')}</th>
              <th className={th}>{t('common.status')}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((c) => (
              <tr key={c.id} className="hover:bg-surface">
                <td className={td}>
                  <Link
                    href={`/collections/${c.id}`}
                    className="font-semibold text-primary-strong hover:underline"
                  >
                    {c.title}
                  </Link>
                  <span className="block font-mono text-xs text-ink-3">{c.slug}</span>
                </td>
                <td className={`${td} tabular`}>
                  {t('collections.productCount', {
                    count: (c.collection_products as unknown as { count: number }[])[0]?.count ?? 0,
                  })}
                </td>
                <td className={`${td} text-ink-2`}>{formatDateTime(c.starts_at)}</td>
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
      <Card title={t('collections.new')} className="mt-6">
        <CollectionForm action={saveCollection} />
      </Card>
    </>
  );
}
