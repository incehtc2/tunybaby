import { parseTry } from '@tuny/domain';

/** Boş → null, geçerli tutar → kuruş, geçersiz → undefined (hata). */
export function kurusOrNull(v: string): number | null | undefined {
  if (v.trim() === '') return null;
  try {
    return parseTry(v);
  } catch {
    return undefined;
  }
}
