/**
 * Web önizlemesi için kv-storage: tarayıcının localStorage'ı. expo-sqlite web'de WebAssembly ve
 * COOP/COEP başlıkları ister; geliştirme önizlemesi için gereksiz karmaşıklık. Arayüz zustand'ın
 * createJSONStorage'ının beklediği getItem/setItem/removeItem ile aynıdır.
 */
const storage = {
  getItem: async (key: string): Promise<string | null> => {
    try {
      return globalThis.localStorage?.getItem(key) ?? null;
    } catch {
      return null; // gizli pencere / engellenmiş depolama: boş başlar
    }
  },
  setItem: async (key: string, value: string): Promise<void> => {
    try {
      globalThis.localStorage?.setItem(key, value);
    } catch {
      // kota dolu veya depolama kapalı: kalıcılık olmadan devam edilir
    }
  },
  removeItem: async (key: string): Promise<void> => {
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
      // yok sayılır
    }
  },
};

export default storage;
