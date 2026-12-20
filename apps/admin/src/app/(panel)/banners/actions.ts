'use server';

import { bannerFormSchema } from '@tuny/domain';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { t } from '@/i18n';
import { failure, formObject, invalid, str, success, type ActionState } from '@/lib/actions';
import { requireSection } from '@/lib/auth';
import { fromLocalInput } from '@/lib/format';

export async function saveBanner(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('banners');
  const parsed = bannerFormSchema.safeParse({
    ...formObject(fd),
    is_active: str(fd, 'is_active'),
    starts_at: fromLocalInput(str(fd, 'starts_at')),
    ends_at: fromLocalInput(str(fd, 'ends_at')),
  });
  if (!parsed.success) return invalid(parsed.error);
  const id = str(fd, 'id');
  if (id) {
    const { error } = await supabase
      .from('banners')
      .update(parsed.data)
      .eq('id', z.uuid().parse(id));
    if (error) return failure(error);
    revalidatePath('/banners');
    return success(t('common.saved'));
  }
  const { error } = await supabase.from('banners').insert(parsed.data);
  if (error) return failure(error);
  revalidatePath('/banners');
  redirect('/banners');
}

export async function deleteBanner(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('banners');
  const { error } = await supabase
    .from('banners')
    .delete()
    .eq('id', z.uuid().parse(str(fd, 'id')));
  if (error) return failure(error);
  revalidatePath('/banners');
  redirect('/banners');
}
