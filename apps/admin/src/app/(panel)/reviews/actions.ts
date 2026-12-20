'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { t } from '@/i18n';
import { failure, str, success, type ActionState } from '@/lib/actions';
import { requireSection } from '@/lib/auth';

export async function moderateReview(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('reviews');
  const status = z.enum(['approved', 'rejected', 'pending']).parse(str(fd, 'status'));
  const { error } = await supabase
    .from('reviews')
    .update({ status })
    .eq('id', z.uuid().parse(str(fd, 'id')));
  if (error) return failure(error);
  revalidatePath('/reviews');
  revalidatePath('/');
  return success(t('common.saved'));
}
