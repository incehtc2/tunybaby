import { SIZE_CODES } from '@tuny/domain';
import { lightColors } from '@tuny/tokens';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ActionForm, Checkbox, Field, SubmitButton } from '@/components/forms';
import { ImageManager } from '@/components/products/ImageManager';
import { ProductForm } from '@/components/products/ProductForm';
import { VariantsTable } from '@/components/products/VariantsTable';
import { Badge, Card, PageHeader } from '@/components/ui';
import { t } from '@/i18n';
import { requireSection } from '@/lib/auth';
import { categoryOptions } from '@/lib/catalog';
import { addColor, deleteColor, generateVariants, saveVariants, updateProduct } from '../actions';

export const metadata: Metadata = { title: t('products.title') };

export default async function ProductEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase } = await requireSection('products');
  const created = (await searchParams).created === '1';

  const [{ data: product }, categories, { data: colors }, { data: variants }, { data: images }] =
    await Promise.all([
      supabase.from('products').select('*').eq('id', id).maybeSingle(),
      categoryOptions(supabase),
      supabase
        .from('product_colors')
        .select('id, name, hex, pattern, sort_order')
        .eq('product_id', id)
        .order('sort_order'),
      supabase
        .from('product_variants')
        .select(
          'id, sku, size, color_id, price_override_kurus, stock_qty, chest_cm, length_cm, sleeve_cm, is_active',
        )
        .eq('product_id', id),
      supabase
        .from('product_images')
        .select('id, url, alt_text, color_id, sort_order')
        .eq('product_id', id)
        .order('sort_order'),
    ]);
  if (!product) notFound();

  const colorName = new Map(
    (colors ?? []).map((c) => [c.id, c.pattern ? `${c.name} (${c.pattern})` : c.name]),
  );
  const colorOrder = new Map((colors ?? []).map((c, i) => [c.id, i]));
  const sortedVariants = [...(variants ?? [])]
    .sort(
      (a, b) =>
        (colorOrder.get(a.color_id) ?? 0) - (colorOrder.get(b.color_id) ?? 0) ||
        SIZE_CODES.indexOf(a.size) - SIZE_CODES.indexOf(b.size),
    )
    .map((v) => ({ ...v, color: colorName.get(v.color_id) ?? '' }));

  return (
    <>
      <PageHeader
        title={product.name}
        back={{ href: '/products', label: t('products.title') }}
        description={
          <span className="flex items-center gap-2">
            <Badge tone={product.is_active ? 'success' : 'neutral'}>
              {product.is_active ? t('common.active') : t('common.inactive')}
            </Badge>
            {product.is_demo && <Badge tone="primary">{t('app.demo')}</Badge>}
            <span className="font-mono text-xs">{product.slug}</span>
          </span>
        }
      />
      {created && (
        <p role="status" className="mb-4 rounded-lg bg-success-bg p-3 text-sm text-success">
          {t('products.created')}
        </p>
      )}

      <div className="space-y-6">
        <Card>
          <ProductForm
            action={updateProduct}
            defaults={product}
            categories={categories}
            submitLabel={t('common.save')}
          />
        </Card>

        <Card title={t('products.colors')}>
          {colors && colors.length > 0 && (
            <ul className="mb-4 flex flex-wrap gap-3">
              {colors.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center gap-2 rounded-pill border border-line py-1 pr-1 pl-2"
                >
                  <span
                    aria-hidden
                    className="size-5 rounded-full border border-line-strong"
                    style={{ background: c.hex }}
                  />
                  <span className="text-sm">{colorName.get(c.id)}</span>
                  <ActionForm action={deleteColor} confirmText={t('common.confirm')}>
                    <input type="hidden" name="product_id" value={id} />
                    <input type="hidden" name="color_id" value={c.id} />
                    <SubmitButton variant="ghost" className="min-h-8 px-2 text-xs">
                      <span aria-hidden>✕</span>
                      <span className="sr-only">
                        {t('products.deleteColor')} {c.name}
                      </span>
                    </SubmitButton>
                  </ActionForm>
                </li>
              ))}
            </ul>
          )}
          <ActionForm
            action={addColor}
            className="grid items-end gap-3 sm:grid-cols-[1fr_8rem_1fr_auto]"
            resetOnSuccess
          >
            <input type="hidden" name="product_id" value={id} />
            <Field name="name" label={t('products.colorName')} required maxLength={40} />
            <Field
              name="hex"
              label={t('products.colorHex')}
              type="color"
              defaultValue={lightColors.background}
              className="[&_input]:h-10 [&_input]:p-1"
            />
            <Field
              name="pattern"
              label={t('products.pattern')}
              optional={t('common.optional')}
              maxLength={40}
            />
            <SubmitButton variant="secondary">{t('products.addColor')}</SubmitButton>
          </ActionForm>
        </Card>

        {colors && colors.length > 0 && (
          <Card title={t('products.matrix')}>
            <p className="mb-4 text-sm text-ink-2">{t('products.matrixHint')}</p>
            <ActionForm action={generateVariants} className="space-y-4">
              <input type="hidden" name="product_id" value={id} />
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">{t('products.colors')}</legend>
                <div className="flex flex-wrap gap-4">
                  {colors.map((c) => (
                    <Checkbox
                      key={c.id}
                      name="colors"
                      value={c.id}
                      label={colorName.get(c.id) ?? c.name}
                      defaultChecked
                    />
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">{t('products.sizes')}</legend>
                <div className="flex flex-wrap gap-4">
                  {SIZE_CODES.map((s) => (
                    <Checkbox key={s} name="sizes" value={s} label={s} />
                  ))}
                </div>
              </fieldset>
              <SubmitButton variant="secondary">{t('products.generate')}</SubmitButton>
            </ActionForm>
          </Card>
        )}

        {sortedVariants.length > 0 && (
          <Card title={t('products.variants')}>
            <VariantsTable productId={id} variants={sortedVariants} action={saveVariants} />
          </Card>
        )}

        <Card title={t('products.images')}>
          <ImageManager
            productId={id}
            productName={product.name}
            colors={(colors ?? []).map((c) => ({ id: c.id, name: colorName.get(c.id) ?? c.name }))}
            initial={images ?? []}
          />
        </Card>
      </div>
    </>
  );
}
