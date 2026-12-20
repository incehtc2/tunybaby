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
  setTheme: (t: ThemePreference) => void;
  markOnboardingSeen: () => void;
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'system',
      onboardingSeen: false,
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
