import type { Metadata } from 'next';
import { ProductForm } from '@/components/products/ProductForm';
import { Card, PageHeader } from '@/components/ui';
import { t } from '@/i18n';
import { requireSection } from '@/lib/auth';
import { categoryOptions } from '@/lib/catalog';
import { createProduct } from '../actions';

export const metadata: Metadata = { title: t('products.new') };

export default async function NewProductPage() {
  const { supabase } = await requireSection('products');
  const categories = await categoryOptions(supabase);
  return (
    <>
      <PageHeader
        title={t('products.new')}
        back={{ href: '/products', label: t('products.title') }}
      />
      <Card>
        <ProductForm
          action={createProduct}
          categories={categories}
          submitLabel={t('common.create')}
        />
      </Card>
    </>
  );
}
