import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/**
 * Hassas olmayan cihaz tercihleri (tema, onboarding görüldü mü).
 * Token ve kişisel veri burada TUTULMAZ (bkz. secure-storage.ts).
 */
export type ThemePreference = 'system' | 'light' | 'dark';

interface PreferencesState {
  theme: ThemePreference;
  onboardingSeen: boolean;
  /** PLP görünümü: iki sütun veya tek sütun büyük (spec §5.3). */
  listLayout: 'grid' | 'list';
  setListLayout: (l: 'grid' | 'list') => void;
  /** Bildirim izni açıklama ekranı gösterildi mi (bir kez, spec §10). */
  pushAsked: boolean;
  markPushAsked: () => void;
  setTheme: (t: ThemePreference) => void;
  markOnboardingSeen: () => void;
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'system',
      onboardingSeen: false,
      listLayout: 'grid',
      setListLayout: (listLayout) => set({ listLayout }),
      pushAsked: false,
      markPushAsked: () => set({ pushAsked: true }),
      setTheme: (theme) => set({ theme }),
      markOnboardingSeen: () => set({ onboardingSeen: true }),
    }),
    {
      name: 'tuny.preferences',
      storage: createJSONStorage(() => Storage),
      version: 1,
    },
  ),
);
