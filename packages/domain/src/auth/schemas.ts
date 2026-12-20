import { z } from 'zod';

/**
 * Kimlik doğrulama form şemaları (spec §5.1). Hata mesajları i18n anahtarıdır;
 * arayüz bunları `t()` ile çevirir (spec §16.3).
 */

export const emailSchema = z.string().trim().toLowerCase().email('validation.email');

export const PASSWORD_MIN = 8;

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, 'validation.passwordMin')
  .max(72, 'validation.passwordMax') // bcrypt sınırı
  .regex(/[A-Za-zÇĞİÖŞÜçğıöşü]/, 'validation.passwordLetter')
  .regex(/\d/, 'validation.passwordDigit');

export type PasswordStrength = 0 | 1 | 2 | 3 | 4;

/** Güç göstergesi için kaba skor (spec §5.1). Doğrulama değil, yalnızca geri bildirimdir. */
export function passwordStrength(pw: string): PasswordStrength {
  let score = 0;
  if (pw.length >= PASSWORD_MIN) score++;
  if (pw.length >= 12) score++;
  if (/[a-zçğıöşü]/.test(pw) && /[A-ZÇĞİÖŞÜ]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9ÇĞİÖŞÜçğıöşü]/.test(pw)) score++;
  return Math.min(score, 4) as PasswordStrength;
}

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'validation.required'),
});

export const signUpSchema = z.object({
  fullName: z.string().trim().min(2, 'validation.nameMin').max(80),
  email: emailSchema,
  password: passwordSchema,
  /** KVKK aydınlatma metni onayı: zorunlu. */
  kvkkAccepted: z.literal(true, { message: 'validation.kvkkRequired' }),
  /** Ticari elektronik ileti onayı: isteğe bağlı, varsayılan kapalı (spec §9). */
  marketingConsent: z.boolean().default(false),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

/** Türkiye cep telefonu, E.164'e normalize edilir: +905XXXXXXXXX */
export const trPhoneSchema = z
  .string()
  .transform((v) => v.replace(/[\s()-]/g, ''))
  .transform((v) => (v.startsWith('+90') ? v : v.startsWith('0') ? `+9${v}` : `+90${v}`))
  .pipe(z.string().regex(/^\+905\d{9}$/, 'validation.phone'));

export const otpSchema = z.string().regex(/^\d{6}$/, 'validation.otp');

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.input<typeof signUpSchema>;
export type SignUpOutput = z.output<typeof signUpSchema>;
