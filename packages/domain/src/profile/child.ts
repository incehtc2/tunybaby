import { z } from 'zod';

/**
 * Çocuk profili (spec §1.1, §9). Veri minimizasyonu:
 * - Yalnızca doğum ayı/yılı; tam doğum tarihi, fotoğraf, soyadı yok.
 * - Ad isteğe bağlı ve yalnızca ebeveyn görür.
 * - Analitiğe gönderilmez, loglanmaz.
 */
export const childProfileSchema = z
  .object({
    nickname: z
      .string()
      .trim()
      .max(30, 'validation.nicknameMax')
      .optional()
      .transform((v) => (v ? v : null)),
    birthYear: z.number().int(),
    birthMonth: z.number().int().min(1).max(12),
    gender: z.enum(['girl', 'boy']).nullable().default(null),
    heightCm: z.number().min(40).max(120).nullable().default(null),
    weightKg: z.number().min(1.5).max(30).nullable().default(null),
  })
  .superRefine((v, ctx) => {
    const now = new Date();
    const months = (now.getFullYear() - v.birthYear) * 12 + (now.getMonth() + 1 - v.birthMonth);
    // Gelecek tarih reddedilir. Doğum listesi (beklenen bebek) sonraki sürümde (spec §1.1).
    if (months < 0)
      ctx.addIssue({ code: 'custom', path: ['birthMonth'], message: 'validation.birthFuture' });
    // Ürün yelpazesi 0–3 yaş; 6 yaşa kadar profil açılmasına izin verilir (kardeş/büyüyen çocuk).
    if (months > 72)
      ctx.addIssue({ code: 'custom', path: ['birthYear'], message: 'validation.birthTooOld' });
  });

export type ChildProfileInput = z.input<typeof childProfileSchema>;
export type ChildProfile = z.output<typeof childProfileSchema>;
