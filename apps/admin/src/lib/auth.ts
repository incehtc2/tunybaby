import 'server-only';
import { canAccess, type AdminSection, type StaffRole } from '@tuny/domain';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { createClient } from './supabase/server';

export interface Staff {
  id: string;
  email: string;
  roles: StaffRole[];
}

/** Oturumdaki personel. İstek başına bir kez çözülür. Rolü yoksa null değil, boş rol listesi döner. */
export const getStaff = cache(async (): Promise<Staff | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  const { data: roles } = await supabase.rpc('my_staff_roles');
  return {
    id: claims.sub,
    email: typeof claims.email === 'string' ? claims.email : '',
    roles: (roles ?? []) as StaffRole[],
  };
});

/**
 * Sayfa ve action'ların girişinde çağrılır. Yetkisiz bölüm 404 döner (varlığı açık edilmez).
 * Asıl yetki veritabanındadır; bu kontrol arayüz ve erken hata içindir.
 */
export async function requireSection(section: AdminSection) {
  const staff = await getStaff();
  if (!staff) redirect('/login');
  if (staff.roles.length === 0) redirect('/login?error=no_role');
  if (!canAccess(section, staff.roles)) notFound();
  const supabase = await createClient();
  return { staff, supabase };
}
