import type { Session } from '@supabase/supabase-js';
import { useEffect, type ReactNode } from 'react';
import { create } from 'zustand';
import { queryClient } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';

/**
 * Oturum durumu. Mağaza girişsiz gezilir (ana sayfa, katalog, ürün, favoriler, sepet); giriş yalnızca
 * ödeme adımında ve hesaba bağlı özelliklerde istenir (karar: 2026-12-21).
 */
type Status = 'loading' | 'signedIn' | 'signedOut';

interface SessionState {
  status: Status;
  session: Session | null;
}

export const useSession = create<SessionState>(() => ({
  status: 'loading',
  session: null,
}));

export function SessionProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      useSession.setState({
        session: data.session,
        status: data.session ? 'signedIn' : 'signedOut',
      });
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      useSession.setState({ session, status: session ? 'signedIn' : 'signedOut' });
      // Başka kullanıcının verisi önbellekte kalmasın.
      if (event === 'SIGNED_OUT') queryClient.clear();
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return children;
}

export const useUserId = () => useSession((s) => s.session?.user.id ?? null);
