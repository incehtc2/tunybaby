const mockStore = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 0,
  getItemAsync: jest.fn(async (k: string) => mockStore.get(k) ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => {
    if (!/^[A-Za-z0-9._-]+$/.test(k)) throw new Error(`Geçersiz anahtar: ${k}`);
    mockStore.set(k, v);
  }),
  deleteItemAsync: jest.fn(async (k: string) => void mockStore.delete(k)),
}));

import { CHUNK_SIZE, secureSessionStorage, splitIntoChunks } from './secure-storage';

const KEY = 'sb-demo-auth-token';

beforeEach(() => mockStore.clear());

describe('secureSessionStorage', () => {
  it('büyük oturum değerini parçalara bölüp aynen geri okur', async () => {
    const big = JSON.stringify({ access_token: 'a'.repeat(3000), refresh_token: 'r'.repeat(900) });
    await secureSessionStorage.setItem(KEY, big);
    const chunks = [...mockStore.keys()].filter((k) => /\.\d+$/.test(k));
    expect(chunks.length).toBe(Math.ceil(big.length / CHUNK_SIZE));
    for (const k of chunks) expect(mockStore.get(k)!.length).toBeLessThanOrEqual(CHUNK_SIZE);
    expect(await secureSessionStorage.getItem(KEY)).toBe(big);
  });

  it('kısalan oturumda eski parçalar silinir', async () => {
    await secureSessionStorage.setItem(KEY, 'x'.repeat(CHUNK_SIZE * 3));
    await secureSessionStorage.setItem(KEY, 'kısa');
    expect(await secureSessionStorage.getItem(KEY)).toBe('kısa');
    expect([...mockStore.keys()].filter((k) => /\.\d+$/.test(k))).toHaveLength(1);
  });

  it('eksik parça varsa bozuk oturum temizlenir ve null döner', async () => {
    await secureSessionStorage.setItem(KEY, 'y'.repeat(CHUNK_SIZE * 2));
    mockStore.delete([...mockStore.keys()].find((k) => k.endsWith('.1'))!);
    expect(await secureSessionStorage.getItem(KEY)).toBeNull();
    expect(mockStore.size).toBe(0);
  });

  it('removeItem tüm parçaları siler', async () => {
    await secureSessionStorage.setItem(KEY, 'z'.repeat(CHUNK_SIZE * 2 + 1));
    await secureSessionStorage.removeItem(KEY);
    expect(mockStore.size).toBe(0);
  });

  it('olmayan anahtar null', async () => {
    expect(await secureSessionStorage.getItem('yok')).toBeNull();
  });
});

describe('splitIntoChunks', () => {
  it('boş değer tek boş parça', () => {
    expect(splitIntoChunks('')).toEqual(['']);
  });
});
