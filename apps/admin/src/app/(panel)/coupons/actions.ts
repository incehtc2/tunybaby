'use server';

import { couponFormSchema } from '@tuny/domain';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { t } from '@/i18n';
import { failure, formObject, invalid, str, success, type ActionState } from '@/lib/actions';
import { requireSection } from '@/lib/auth';
import { fromLocalInput } from '@/lib/format';

function parse(fd: FormData) {
  const o = formObject(fd);
  return couponFormSchema.safeParse({
    ...o,
    starts_at: fromLocalInput(str(fd, 'starts_at')),
    ends_at: fromLocalInput(str(fd, 'ends_at')),
  });
}

export async function saveCoupon(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('coupons');
  const parsed = parse(fd);
  if (!parsed.success) return invalid(parsed.error);
  const id = str(fd, 'id');
  if (id) {
    const { error } = await supabase
      .from('coupons')
      .update(parsed.data)
      .eq('id', z.uuid().parse(id));
    if (error) return failure(error);
    revalidatePath('/coupons');
    return success(t('common.saved'));
  }
  const { error } = await supabase.from('coupons').insert(parsed.data);
  if (error) return failure(error);
  revalidatePath('/coupons');
  redirect('/coupons');
}

export async function deleteCoupon(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('coupons');
  const { error } = await supabase
    .from('coupons')
    .delete()
    .eq('id', z.uuid().parse(str(fd, 'id')));
  if (error) return failure(error);
  revalidatePath('/coupons');
  redirect('/coupons');
}
