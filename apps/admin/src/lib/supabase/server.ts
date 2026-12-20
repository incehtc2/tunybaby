import 'server-only';
import { createServerClient } from '@supabase/ssr';
import type { Database } from '@tuny/domain';
import { cookies } from 'next/headers';
import { env } from '../env';

/**
 * Sunucu bileşenleri ve server action'lar için istemci. Personelin kendi oturumuyla çalışır;
 * yetki RLS ve admin_* fonksiyonlarındaki rol kontrolüyle sağlanır (service_role kullanılmaz).
 */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient<Database>(env.supabaseUrl, env.supabaseKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet)
            cookieStore.set(name, value, options);
        } catch {
          // Sunucu bileşeninden çağrıldığında çerez yazılamaz; oturumu proxy yeniler.
        }
      },
    },
  });
}

export type ServerClient = Awaited<ReturnType<typeof createClient>>;
