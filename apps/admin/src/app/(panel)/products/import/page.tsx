import type { Metadata } from 'next';
import { Card, PageHeader } from '@/components/ui';
import { t } from '@/i18n';
import { requireSection } from '@/lib/auth';
import { ImportForm } from './ImportForm';

export const metadata: Metadata = { title: t('import.title') };

export default async function ImportPage() {
  await requireSection('products');
  return (
    <>
      <PageHeader
        title={t('import.title')}
        description={t('import.lead')}
        back={{ href: '/products', label: t('products.title') }}
      />
      <Card>
        <ImportForm />
      </Card>
    </>
  );
}
