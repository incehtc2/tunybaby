import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CollectionForm } from '@/components/CollectionForm';
import { ActionForm, Field, SubmitButton } from '@/components/forms';
import { Card, PageHeader } from '@/components/ui';
import { t } from '@/i18n';
import { requireSection } from '@/lib/auth';
import { toLocalInput } from '@/lib/format';
import {
  addToCollection,
  deleteCollection,
  removeFromCollection,
  saveCollection,
} from '../actions';

export const metadata: Metadata = { title: t('collections.title') };

export default async function CollectionEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase } = await requireSection('collections');
  const [{ data: c }, { data: items }] = await Promise.all([
    supabase.from('collections').select('*').eq('id', id).maybeSingle(),
    supabase
      .from('collection_products')
      .select('product_id, sort_order, products(name, slug, is_active)')
      .eq('collection_id', id)
      .order('sort_order'),
  ]);
  if (!c) notFound();
  return (
    <>
      <PageHeader title={c.title} back={{ href: '/collections', label: t('collections.title') }} />
      <div className="grid gap-6 xl:grid-cols-[3fr_2fr]">
        <Card>
          <CollectionForm
            action={saveCollection}
            d={{ ...c, starts_at: toLocalInput(c.starts_at), ends_at: toLocalInput(c.ends_at) }}
          />
        </Card>
        <Card title={t('collections.products')}>
          <ul className="mb-4 divide-y divide-line">
            {(items ?? []).map((i) => (
              <li key={i.product_id} className="flex items-center justify-between gap-3 py-2">
                <span>
                  {i.products?.name}
                  <span className="block font-mono text-xs text-ink-3">{i.products?.slug}</span>
                </span>
                <ActionForm action={removeFromCollection}>
                  <input type="hidden" name="collection_id" value={id} />
                  <input type="hidden" name="product_id" value={i.product_id} />
                  <SubmitButton variant="ghost">{t('collections.removeProduct')}</SubmitButton>
                </ActionForm>
              </li>
            ))}
          </ul>
          <ActionForm action={addToCollection} className="flex items-end gap-2" resetOnSuccess>
            <input type="hidden" name="collection_id" value={id} />
            <Field name="slug" label={t('collections.addProduct')} className="flex-1" />
            <SubmitButton variant="secondary">{t('common.add')}</SubmitButton>
          </ActionForm>
        </Card>
      </div>
      <ActionForm action={deleteCollection} confirmText={t('common.confirm')} className="mt-6">
        <input type="hidden" name="id" value={c.id} />
        <SubmitButton variant="danger">{t('common.delete')}</SubmitButton>
      </ActionForm>
    </>
  );
}
