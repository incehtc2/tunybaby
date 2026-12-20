import { pushRecent } from '@tuny/domain';
import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/**
 * Cihazda tutulan kısa listeler: son gezilen ürünler (spec §5.5) ve son aramalar (spec §5.4).
 * Kişisel veri değildir; sunucuya gönderilmez.
 */
const MAX_VIEWED = 20;
const MAX_SEARCHES = 8;

interface RecentState {
  viewed: string[];
  searches: string[];
  addViewed: (productId: string) => void;
  addSearch: (q: string) => void;
  removeSearch: (q: string) => void;
  clearSearches: () => void;
}

const sameQuery = (a: string, b: string) =>
  a.toLocaleLowerCase('tr-TR') === b.toLocaleLowerCase('tr-TR');

export const useRecent = create<RecentState>()(
  persist(
    (set) => ({
      viewed: [],
      searches: [],
      addViewed: (id) => set((s) => ({ viewed: pushRecent(s.viewed, id, MAX_VIEWED) })),
      addSearch: (q) => {
        const t = q.trim();
        if (t) set((s) => ({ searches: pushRecent(s.searches, t, MAX_SEARCHES, sameQuery) }));
      },
      removeSearch: (q) => set((s) => ({ searches: s.searches.filter((x) => x !== q) })),
      clearSearches: () => set({ searches: [] }),
    }),
    { name: 'tuny.recent', storage: createJSONStorage(() => Storage), version: 1 },
  ),
);
