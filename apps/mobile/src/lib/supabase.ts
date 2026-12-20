import type { Database } from '@tuny/domain';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { env } from './env';
import { secureSessionStorage } from './secure-storage';

/**
 * Tip güvenli Supabase istemcisi (spec §3.2). `Database` tipi migration'lardan üretilir
 * (`pnpm db:types`). Fiyat/stok kararı istemcide verilmez; yazma işlemleri RLS ile sınırlıdır.
 */
export const supabase = createClient<Database>(env.supabaseUrl, env.supabasePublishableKey, {
  auth: {
    // Web önizlemesinde SecureStore yoktur; tarayıcının varsayılan depolaması kullanılır.
    storage: Platform.OS === 'web' ? undefined : secureSessionStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Uygulama ön plandayken token otomatik yenilenir; arka planda durdurulur (spec §9 oturum yenileme).
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
