import { z } from 'zod';

/**
 * Ortam değişkenleri tek noktadan, doğrulanarak okunur.
 * Expo, EXPO_PUBLIC_* değişkenlerini derleme anında satır içine yazar; bu yüzden
 * `process.env.X` ifadeleri açıkça yazılmalıdır (dinamik erişim çalışmaz).
 */
const schema = z.object({
  appEnv: z.enum(['development', 'staging', 'production']).default('development'),
  supabaseUrl: z.string().url(),
  supabasePublishableKey: z
    .string()
    .min(20)
    // Güvenlik ağı: secret/service_role anahtarı yanlışlıkla mobil pakete girmesin.
    .refine((k) => !k.startsWith('sb_secret_'), 'Secret anahtar mobil uygulamada kullanılamaz'),
});

export type Env = z.infer<typeof schema>;

const parsed = schema.safeParse({
  appEnv: process.env.EXPO_PUBLIC_APP_ENV,
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
  supabasePublishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
});

if (!parsed.success) {
  // Değer içermeyen, yalnızca alan adlarını gösteren hata (anahtar loglanmaz, spec §16.7).
  const fields = parsed.error.issues.map((i) => i.path.join('.')).join(', ');
  throw new Error(
    `Eksik veya geçersiz ortam değişkeni: ${fields}. apps/mobile/.env.example dosyasına bakın.`,
  );
}

export const env: Env = parsed.data;
