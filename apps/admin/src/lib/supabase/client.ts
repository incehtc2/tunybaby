import { createBrowserClient } from '@supabase/ssr';
import type { Database } from '@tuny/domain';

/** Tarayıcı istemcisi: yalnızca görsel yükleme gibi doğrudan depolama işlemlerinde kullanılır. */
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
