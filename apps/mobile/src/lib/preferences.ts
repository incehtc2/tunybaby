import Storage from '@/lib/kv-storage';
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

/**
 * Kayıtlı tercihlerin sürüm geçişi. v3'e geçerken tema tercihi bir kez açığa sıfırlanır (karar 2026-12-22:
 * varsayılan açık tema). Önceki sürümlerde varsayılan "system" idi ve kayıtlı değer kullanıcının seçimiyle
 * ayırt edilemiyordu; karanlık moddaki telefonlar açılıştan hemen sonra koyuya dönüyordu. Sonraki seçimler korunur.
 */
export function migratePreferences(persisted: unknown, version: number): Partial<PreferencesState> {
  const state = (persisted ?? {}) as Partial<PreferencesState>;
  return version < 3 ? { ...state, theme: 'light' } : state;
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      // Varsayılan açık tema: krem-altın marka kimliği (karar 2026-12-22). Koyu tema Hesabım'dan seçilir.
      theme: 'light',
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
      version: 3,
      migrate: migratePreferences,
    },
  ),
);
