import type { Session } from '@supabase/supabase-js';
import { useEffect, type ReactNode } from 'react';
import { create } from 'zustand';
import { queryClient } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';

/**
 * Oturum durumu. Misafir modu ayrı bir bayraktır: misafir gezebilir ve ödeme yapabilir (spec §2.1),
 * giriş ekranını tekrar görmez.
 */
type Status = 'loading' | 'signedIn' | 'signedOut';

interface SessionState {
  status: Status;
  session: Session | null;
  guest: boolean;
  continueAsGuest: () => void;
}

export const useSession = create<SessionState>((set) => ({
  status: 'loading',
  session: null,
  guest: false,
  continueAsGuest: () => set({ guest: true }),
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
      useSession.setState((s) => ({
        session,
        status: session ? 'signedIn' : 'signedOut',
        guest: session ? false : s.guest,
      }));
      // Başka kullanıcının verisi önbellekte kalmasın.
      if (event === 'SIGNED_OUT') queryClient.clear();
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return children;
}

export const useUserId = () => useSession((s) => s.session?.user.id ?? null);
