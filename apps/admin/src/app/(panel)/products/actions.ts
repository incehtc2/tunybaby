'use server';

import { missingVariants, productCode, SIZE_CODES, type SizeCode } from '@tuny/domain';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { t } from '@/i18n';
import { failure, formObject, invalid, str, success, type ActionState } from '@/lib/actions';
import { requireSection } from '@/lib/auth';
import { kurusOrNull } from '@/lib/parse';
import { colorFormSchema, productFormSchema } from '@/lib/product-form';

const uuid = z.uuid();

export async function createProduct(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('products');
  const parsed = productFormSchema.safeParse(formObject(fd));
  if (!parsed.success) return invalid(parsed.error);
  const { data, error } = await supabase.from('products').insert(parsed.data).select('id').single();
  if (error) return failure(error);
  revalidatePath('/products');
  redirect(`/products/${data.id}?created=1`);
}

export async function updateProduct(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('products');
  const id = uuid.parse(str(fd, 'id'));
  const parsed = productFormSchema.safeParse(formObject(fd));
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await supabase.from('products').update(parsed.data).eq('id', id);
  if (error) return failure(error);
  revalidatePath('/products');
  revalidatePath(`/products/${id}`);
  return success(t('common.saved'));
}

export async function addColor(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('products');
  const productId = uuid.parse(str(fd, 'product_id'));
  const parsed = colorFormSchema.safeParse(formObject(fd));
  if (!parsed.success) return invalid(parsed.error);
  const { count } = await supabase
    .from('product_colors')
    .select('id', { count: 'exact', head: true })
    .eq('product_id', productId);
  const { error } = await supabase
    .from('product_colors')
    .insert({ ...parsed.data, product_id: productId, sort_order: count ?? 0 });
  if (error) return failure(error);
  revalidatePath(`/products/${productId}`);
  return success(t('common.saved'));
}

export async function deleteColor(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('products');
  const productId = uuid.parse(str(fd, 'product_id'));
  const { error } = await supabase
    .from('product_colors')
    .delete()
    .eq('id', uuid.parse(str(fd, 'color_id')))
    .eq('product_id', productId);
  // Sipariş geçmişi kalem anlık görüntüsünde tutulduğu için varyant silinmesi siparişleri etkilemez.
  if (error) return failure(error);
  revalidatePath(`/products/${productId}`);
  return success(t('common.saved'));
}

/** Renk × beden matrisinden eksik varyantları oluşturur (stok 0, satışta). */
export async function generateVariants(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('products');
  const productId = uuid.parse(str(fd, 'product_id'));
  const colorIds = fd.getAll('colors').map(String);
  const sizes = fd
    .getAll('sizes')
    .map(String)
    .filter((s): s is SizeCode => (SIZE_CODES as readonly string[]).includes(s));
  if (colorIds.length === 0 || sizes.length === 0)
    return { ok: false, message: t('validation.required') };

  const [{ data: product }, { data: colors }, { data: existing }] = await Promise.all([
    supabase.from('products').select('slug').eq('id', productId).single(),
    supabase
      .from('product_colors')
      .select('id, name')
      .eq('product_id', productId)
      .in('id', colorIds),
    supabase.from('product_variants').select('color_id, size, sku').eq('product_id', productId),
  ]);
  if (!product || !colors) return failure(null);

  // SKU ürünler arasında da benzersiz olmalı: aynı koda sahip başka ürün varsa sıra numarası artar.
  let code = productCode(product.slug);
  for (let seq = 2; seq < 100; seq++) {
    const { count } = await supabase
      .from('product_variants')
      .select('id', { count: 'exact', head: true })
      .like('sku', `TB-${code}-%`)
      .neq('product_id', productId);
    if (!count) break;
    code = productCode(product.slug, seq);
  }
  const rows = missingVariants(code, colors, sizes, existing ?? []).map((v) => ({
    ...v,
    product_id: productId,
    stock_qty: 0,
  }));
  if (rows.length === 0) return success(t('products.generated', { count: 0 }));
  const { error } = await supabase.from('product_variants').insert(rows);
  if (error) return failure(error);
  revalidatePath(`/products/${productId}`);
  return success(t('products.generated', { count: rows.length }));
}

const numOrNull = (v: string) => {
  const n = Number(v.replace(',', '.'));
  return v.trim() === '' || !Number.isFinite(n) ? null : Math.round(n * 10) / 10;
};

/** Varyant tablosu: fiyat, stok, ölçü ve satış durumu tek seferde kaydedilir. */
export async function saveVariants(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('products');
  const productId = uuid.parse(str(fd, 'product_id'));
  const ids = fd
    .getAll('variant_ids')
    .map(String)
    .filter((v) => uuid.safeParse(v).success);
  const fieldErrors: Record<string, string> = {};
  const updates = ids.map((id) => {
    const price = kurusOrNull(str(fd, `price_${id}`));
    const stock = Number(str(fd, `stock_${id}`));
    if (price === undefined) fieldErrors[`price_${id}`] = t('validation.price');
    if (!Number.isInteger(stock) || stock < 0)
      fieldErrors[`stock_${id}`] = t('validation.stockQty');
    return {
      id,
      price_override_kurus: price ?? null,
      stock_qty: stock,
      chest_cm: numOrNull(str(fd, `chest_${id}`)),
      length_cm: numOrNull(str(fd, `length_${id}`)),
      sleeve_cm: numOrNull(str(fd, `sleeve_${id}`)),
      is_active: fd.get(`active_${id}`) === 'on',
    };
  });
  if (Object.keys(fieldErrors).length)
    return { ok: false, message: t('validation.invalid'), fieldErrors };
  for (const { id, ...patch } of updates) {
    const { error } = await supabase
      .from('product_variants')
      .update(patch)
      .eq('id', id)
      .eq('product_id', productId);
    if (error) return failure(error);
  }
  revalidatePath(`/products/${productId}`);
  revalidatePath('/stock');
  return success(t('common.saved'));
}
