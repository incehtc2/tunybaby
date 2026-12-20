import { favoritesToUpload } from '@tuny/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import Storage from 'expo-sqlite/kv-store';
import { useCallback, useEffect, useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useUserId } from '@/features/auth/session';
import { supabase } from '@/lib/supabase';

/**
 * Favoriler (spec §5.6):
 *  - Misafir: cihazda saklanır.
 *  - Giriş yapmış: sunucuda (favorites tablosu, RLS ile yalnızca sahibi).
 *  - Giriş anında yerel liste hesaba yüklenir, sonra yerel liste temizlenir (tek liste).
 */

interface LocalFavorites {
  ids: string[];
  toggle: (id: string) => void;
  clear: () => void;
}

export const useLocalFavorites = create<LocalFavorites>()(
  persist(
    (set) => ({
      ids: [],
      toggle: (id) =>
        set((s) => ({ ids: s.ids.includes(id) ? s.ids.filter((x) => x !== id) : [id, ...s.ids] })),
      clear: () => set({ ids: [] }),
    }),
    { name: 'tuny.favorites.guest', storage: createJSONStorage(() => Storage), version: 1 },
  ),
);

const favoritesKey = (uid: string | null) => ['favorites', uid] as const;

async function fetchServerFavorites(): Promise<string[]> {
  const { data, error } = await supabase
    .from('favorites')
    .select('product_id')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data.map((r) => r.product_id);
}

/** Favori kimlikleri ve geçiş fonksiyonu. Sunucu tarafında iyimser güncelleme yapılır. */
export function useFavorites() {
  const uid = useUserId();
  const qc = useQueryClient();
  const localIds = useLocalFavorites((s) => s.ids);
  const toggleLocal = useLocalFavorites((s) => s.toggle);

  const server = useQuery({
    queryKey: favoritesKey(uid),
    queryFn: fetchServerFavorites,
    enabled: !!uid,
  });

  const mutation = useMutation({
    mutationFn: async ({ id, add }: { id: string; add: boolean }) => {
      if (!uid) return;
      const res = add
        ? await supabase.from('favorites').upsert({ user_id: uid, product_id: id })
        : await supabase.from('favorites').delete().eq('user_id', uid).eq('product_id', id);
      if (res.error) throw res.error;
    },
    onMutate: async ({ id, add }) => {
      await qc.cancelQueries({ queryKey: favoritesKey(uid) });
      const prev = qc.getQueryData<string[]>(favoritesKey(uid));
      qc.setQueryData<string[]>(favoritesKey(uid), (old = []) =>
        add ? [id, ...old.filter((x) => x !== id)] : old.filter((x) => x !== id),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => qc.setQueryData(favoritesKey(uid), ctx?.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: favoritesKey(uid) }),
  });

  const serverIds = server.data;
  const ids = useMemo(() => (uid ? (serverIds ?? []) : localIds), [uid, serverIds, localIds]);
  const isFavorite = useCallback((id: string) => ids.includes(id), [ids]);

  const toggle = useCallback(
    (id: string) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (uid) mutation.mutate({ id, add: !ids.includes(id) });
      else toggleLocal(id);
    },
    [uid, ids, mutation, toggleLocal],
  );

  return {
    ids,
    isFavorite,
    toggle,
    isLoading: !!uid && server.isLoading,
    isError: server.isError,
    refetch: server.refetch,
  };
}

/**
 * Girişte misafir favorilerini hesaba taşır. Kök layout'ta bir kez çalışır.
 */
export function useMergeGuestFavoritesOnLogin() {
  const uid = useUserId();
  const qc = useQueryClient();
  useEffect(() => {
    if (!uid) return;
    const local = useLocalFavorites.getState().ids;
    if (!local.length) return;
    let cancelled = false;
    void (async () => {
      try {
        const server = await fetchServerFavorites();
        const toUpload = favoritesToUpload(local, server);
        if (toUpload.length) {
          const { error } = await supabase
            .from('favorites')
            .upsert(toUpload.map((product_id) => ({ user_id: uid, product_id })));
          if (error) return; // yerel liste korunur, sonraki girişte tekrar denenir
        }
        if (!cancelled) {
          useLocalFavorites.getState().clear();
          void qc.invalidateQueries({ queryKey: favoritesKey(uid) });
        }
      } catch {
        // Ağ hatası: yerel liste korunur.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [uid, qc]);
}
