import {
  forgotPasswordSchema,
  otpSchema,
  signInSchema,
  signUpSchema,
  trPhoneSchema,
  type SignInInput,
  type SignUpInput,
} from '@tuny/domain';
import * as Linking from 'expo-linking';
import { supabase } from '@/lib/supabase';
import { mapAuthError, type Result } from './errors';

/**
 * Kimlik doğrulama API sözleşmesi (spec §5.1). Ekranlar Supabase'i doğrudan çağırmaz,
 * yalnızca bu fonksiyonları kullanır; girdi her zaman paylaşılan Zod şemasıyla doğrulanır.
 */

async function run<R extends { data: unknown; error: unknown }>(
  fn: () => Promise<R>,
): Promise<Result<R['data']>> {
  try {
    const { data, error } = await fn();
    return error ? { ok: false, error: mapAuthError(error) } : { ok: true, data };
  } catch (e) {
    return { ok: false, error: mapAuthError(e) };
  }
}

export function signInWithEmail(input: SignInInput) {
  const { email, password } = signInSchema.parse(input);
  return run(() => supabase.auth.signInWithPassword({ email, password }));
}

/**
 * Kayıt. KVKK ve pazarlama onayı metadata ile gider; veritabanı tetikleyicisi
 * (handle_new_user) bunları profile ve değişmez rıza geçmişine yazar.
 * Dönüşte `needsEmailConfirmation`: e-posta doğrulaması açıksa oturum hemen açılmaz.
 */
export async function signUpWithEmail(
  input: SignUpInput,
): Promise<Result<{ needsEmailConfirmation: boolean }>> {
  const v = signUpSchema.parse(input);
  const res = await run(() =>
    supabase.auth.signUp({
      email: v.email,
      password: v.password,
      options: {
        data: {
          full_name: v.fullName,
          kvkk_accepted: v.kvkkAccepted,
          marketing_consent: v.marketingConsent,
        },
        emailRedirectTo: Linking.createURL('auth/callback'),
      },
    }),
  );
  return res.ok ? { ok: true, data: { needsEmailConfirmation: res.data.session === null } } : res;
}

/**
 * Şifre sıfırlama. Hesabın var olup olmadığı açıklanmaz (spec §5.1): hız sınırı dışındaki
 * tüm sonuçlar arayüze "başarılı" olarak döner.
 */
export async function requestPasswordReset(email: string): Promise<Result> {
  const v = forgotPasswordSchema.parse({ email });
  const res = await run(() =>
    supabase.auth.resetPasswordForEmail(v.email, { redirectTo: Linking.createURL('auth/reset') }),
  );
  if (!res.ok && (res.error === 'auth.errors.rateLimited' || res.error === 'auth.errors.network'))
    return res;
  return { ok: true, data: undefined };
}

/** Telefon OTP: 1) kod gönder 2) doğrula (spec §5.1). SMS sağlayıcısı Supabase panelinden ayarlanır. */
export function sendPhoneOtp(phone: string) {
  const e164 = trPhoneSchema.parse(phone);
  return run(() => supabase.auth.signInWithOtp({ phone: e164 }));
}

export function verifyPhoneOtp(phone: string, token: string) {
  const e164 = trPhoneSchema.parse(phone);
  return run(() =>
    supabase.auth.verifyOtp({ phone: e164, token: otpSchema.parse(token), type: 'sms' }),
  );
}

// TODO(spec): Apple ve Google girişi için istemci kimlikleri (kullanıcının hesapları) gerekiyor.
// Hazır olduğunda: expo-apple-authentication / Google Sign-In → supabase.auth.signInWithIdToken.
export const socialProvidersEnabled = { apple: false, google: false } as const;

export async function signOut(): Promise<Result> {
  // scope: 'local' → yalnızca bu cihazın oturumu kapanır, ağ yoksa da çalışır.
  return run(async () => ({
    data: undefined,
    error: (await supabase.auth.signOut({ scope: 'local' })).error,
  }));
}

/**
 * Hesap silme (spec §5.11, §17): sunucu fonksiyonu kullanıcıyı ve kişisel verilerini siler,
 * siparişleri anonimleştirir. Ardından yerel oturum temizlenir.
 */
export async function deleteAccount(): Promise<Result> {
  const res = await run(async () => {
    const { error } = await supabase.rpc('delete_my_account');
    return { data: undefined, error };
  });
  if (res.ok) await supabase.auth.signOut({ scope: 'local' });
  return res;
}
