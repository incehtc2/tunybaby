'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { t } from '@/i18n';
import type { ActionState } from '@/lib/actions';
import { createClient } from '@/lib/supabase/server';

const schema = z.object({ email: z.email(), password: z.string().min(1) });

export async function signIn(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = schema.safeParse({ email: fd.get('email'), password: fd.get('password') });
  if (!parsed.success) return { ok: false, message: t('login.invalid') };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  // Hesabın var olup olmadığı açık edilmez: tek, genel mesaj.
  if (error) return { ok: false, message: t('login.invalid') };
  const { data: roles } = await supabase.rpc('my_staff_roles');
  if (!roles || roles.length === 0) {
    await supabase.auth.signOut();
    return { ok: false, message: t('login.noRole') };
  }
  redirect('/');
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
