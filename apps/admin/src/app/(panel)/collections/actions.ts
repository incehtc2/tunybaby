'use server';

import { slugSchema } from '@tuny/domain';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { t } from '@/i18n';
import { failure, invalid, str, success, type ActionState } from '@/lib/actions';
import { requireSection } from '@/lib/auth';
import { fromLocalInput } from '@/lib/format';

const opt = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === '' ? null : v));
const optDate = z.string().transform((v) => (v ? new Date(v).toISOString() : null));

const schema = z
  .object({
    title: z.string().trim().min(2, 'validation.required').max(80),
    slug: slugSchema,
    subtitle: opt(160),
    cover_url: z
      .string()
      .trim()
      .transform((v) => (v === '' ? null : v))
      .pipe(z.url('validation.url').nullable()),
    cover_alt: opt(200),
    sort_order: z.coerce.number().int().min(0).max(999),
    starts_at: optDate,
    ends_at: optDate,
    is_active: z.string().transform((v) => v === 'on'),
  })
  .refine((c) => !c.cover_url || (c.cover_alt?.length ?? 0) >= 3, {
    path: ['cover_alt'],
    message: 'validation.altText',
  })
  .refine((c) => !c.starts_at || !c.ends_at || c.ends_at > c.starts_at, {
    path: ['ends_at'],
    message: 'validation.dateOrder',
  });

const fields = (fd: FormData) => ({
  title: str(fd, 'title'),
  slug: str(fd, 'slug'),
  subtitle: str(fd, 'subtitle'),
  cover_url: str(fd, 'cover_url'),
  cover_alt: str(fd, 'cover_alt'),
  sort_order: str(fd, 'sort_order') || '0',
  starts_at: fromLocalInput(str(fd, 'starts_at')),
  ends_at: fromLocalInput(str(fd, 'ends_at')),
  is_active: str(fd, 'is_active'),
});

export async function saveCollection(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('collections');
  const parsed = schema.safeParse(fields(fd));
  if (!parsed.success) return invalid(parsed.error);
  const id = str(fd, 'id');
  if (id) {
    const { error } = await supabase
      .from('collections')
      .update(parsed.data)
      .eq('id', z.uuid().parse(id));
    if (error) return failure(error);
    revalidatePath(`/collections/${id}`);
    revalidatePath('/collections');
    return success(t('common.saved'));
  }
  const { data, error } = await supabase
    .from('collections')
    .insert(parsed.data)
    .select('id')
    .single();
  if (error) return failure(error);
  revalidatePath('/collections');
  redirect(`/collections/${data.id}`);
}

export async function addToCollection(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('collections');
  const collectionId = z.uuid().parse(str(fd, 'collection_id'));
  const slug = slugSchema.safeParse(str(fd, 'slug').trim());
  if (!slug.success) return { ok: false, fieldErrors: { slug: t('validation.slug') } };
  const { data: p } = await supabase
    .from('products')
    .select('id')
    .eq('slug', slug.data)
    .maybeSingle();
  if (!p)
    return { ok: false, fieldErrors: { slug: t('errors.unknown_product', { detail: slug.data }) } };
  const { count } = await supabase
    .from('collection_products')
    .select('product_id', { count: 'exact', head: true })
    .eq('collection_id', collectionId);
  const { error } = await supabase
    .from('collection_products')
    .insert({ collection_id: collectionId, product_id: p.id, sort_order: count ?? 0 });
  if (error) return failure(error);
  revalidatePath(`/collections/${collectionId}`);
  return success(t('common.saved'));
}

export async function removeFromCollection(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('collections');
  const collectionId = z.uuid().parse(str(fd, 'collection_id'));
  const { error } = await supabase
    .from('collection_products')
    .delete()
    .eq('collection_id', collectionId)
    .eq('product_id', z.uuid().parse(str(fd, 'product_id')));
  if (error) return failure(error);
  revalidatePath(`/collections/${collectionId}`);
  return success(t('common.saved'));
}

export async function deleteCollection(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('collections');
  const { error } = await supabase
    .from('collections')
    .delete()
    .eq('id', z.uuid().parse(str(fd, 'id')));
  if (error) return failure(error);
  revalidatePath('/collections');
  redirect('/collections');
}
