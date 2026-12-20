import * as SecureStore from 'expo-secure-store';

/**
 * Supabase oturumu için güvenli depolama (spec §9: iOS Keychain / Android Keystore).
 *
 * Neden parçalama: SecureStore tek değer için ~2 KB sınırı önerir; Supabase oturum JSON'u
 * (erişim + yenileme token'ı + kullanıcı) bunu aşabilir. Değer parçalara bölünür,
 * parça sayısı ayrı bir anahtarda tutulur.
 *
 * Not: Expo'nun Supabase rehberi expo-sqlite localStorage önerir; ancak spec §9 token'ların
 * güvenli donanım deposunda tutulmasını şart koştuğu için SecureStore tercih edildi.
 */
export const CHUNK_SIZE = 1800;

/** SecureStore anahtarları yalnızca [A-Za-z0-9._-] kabul eder. */
function safeKey(key: string): string {
  return key.replace(/[^A-Za-z0-9._-]/g, '_');
}

const countKey = (key: string) => `${safeKey(key)}.n`;
const chunkKey = (key: string, i: number) => `${safeKey(key)}.${i}`;

const options: SecureStore.SecureStoreOptions = {
  // Cihaz kilidi açıldıktan sonra erişilebilir; yedeğe/başka cihaza taşınmaz.
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

export interface AsyncKeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export function splitIntoChunks(value: string, size = CHUNK_SIZE): string[] {
  if (value.length === 0) return [''];
  const chunks: string[] = [];
  for (let i = 0; i < value.length; i += size) chunks.push(value.slice(i, i + size));
  return chunks;
}

export const secureSessionStorage: AsyncKeyValueStore = {
  async getItem(key) {
    const n = await SecureStore.getItemAsync(countKey(key), options);
    if (n === null) return null;
    const count = Number(n);
    const parts = await Promise.all(
      Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(chunkKey(key, i), options)),
    );
    // Eksik parça → bozuk oturum; temizlenir, kullanıcı yeniden giriş yapar.
    if (parts.some((p) => p === null)) {
      await secureSessionStorage.removeItem(key);
      return null;
    }
    return parts.join('');
  },

  async setItem(key, value) {
    const previous = Number((await SecureStore.getItemAsync(countKey(key), options)) ?? 0);
    const chunks = splitIntoChunks(value);
    await Promise.all(chunks.map((c, i) => SecureStore.setItemAsync(chunkKey(key, i), c, options)));
    await SecureStore.setItemAsync(countKey(key), String(chunks.length), options);
    // Önceki oturum daha uzunsa artan parçaları sil.
    for (let i = chunks.length; i < previous; i++) {
      await SecureStore.deleteItemAsync(chunkKey(key, i), options);
    }
  },

  async removeItem(key) {
    const count = Number((await SecureStore.getItemAsync(countKey(key), options)) ?? 0);
    await Promise.all(
      Array.from({ length: count }, (_, i) =>
        SecureStore.deleteItemAsync(chunkKey(key, i), options),
      ),
    );
    await SecureStore.deleteItemAsync(countKey(key), options);
  },
};
