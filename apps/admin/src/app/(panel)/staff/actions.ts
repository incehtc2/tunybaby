'use server';

import { STAFF_ROLES } from '@tuny/domain';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { t } from '@/i18n';
import { failure, invalid, str, success, type ActionState } from '@/lib/actions';
import { requireSection } from '@/lib/auth';

const schema = z.object({
  email: z.email('validation.invalid'),
  role: z.enum(STAFF_ROLES),
  grant: z.enum(['1', '0']),
});

export async function setRole(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('staff');
  const parsed = schema.safeParse({
    email: str(fd, 'email').trim(),
    role: str(fd, 'role'),
    grant: str(fd, 'grant'),
  });
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await supabase.rpc('admin_set_staff_role', {
    p_email: parsed.data.email,
    p_role: parsed.data.role,
    p_granted: parsed.data.grant === '1',
  });
  if (error) return failure(error);
  revalidatePath('/staff');
  return success(parsed.data.grant === '1' ? t('staff.granted') : t('staff.revoked'));
}
