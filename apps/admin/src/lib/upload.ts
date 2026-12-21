/**
 * Panelden görsel yükleme kuralları (ürün, banner). Dosyalar Supabase Storage'daki herkese açık
 * `product-images` deposuna gider; yazma yetkisi depo politikasında (yönetici, içerik editörü).
 */
export const IMAGE_BUCKET = 'product-images';
export const IMAGE_ACCEPT = ['image/webp', 'image/jpeg', 'image/png'] as const;
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export type ImageFileProblem = 'type' | 'size' | null;

/** Yüklemeden önce istemcide kontrol (depo da aynı sınırları uygular). */
export function imageFileProblem(file: { type: string; size: number }): ImageFileProblem {
  if (!(IMAGE_ACCEPT as readonly string[]).includes(file.type)) return 'type';
  if (file.size > IMAGE_MAX_BYTES) return 'size';
  return null;
}

/** Depo içi yol: klasör/rastgele-ad.uzantı (aynı adlı dosyalar birbirini ezmez). */
export function storagePath(folder: string, file: { type: string }, id: string): string {
  const ext = file.type.split('/')[1] === 'jpeg' ? 'jpg' : file.type.split('/')[1];
  return `${folder}/${id}.${ext}`;
}
