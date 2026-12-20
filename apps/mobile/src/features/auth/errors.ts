/**
 * Supabase Auth hatalarını kullanıcıya gösterilecek i18n anahtarlarına çevirir.
 * Ham hata mesajı kullanıcıya gösterilmez ve loglanmaz (spec §9).
 */
export type AuthErrorKey =
  | 'auth.errors.invalidCredentials'
  | 'auth.errors.emailNotConfirmed'
  | 'auth.errors.rateLimited'
  | 'auth.errors.weakPassword'
  | 'auth.errors.network'
  | 'auth.errors.unknown';

interface MaybeAuthError {
  code?: string;
  status?: number;
  name?: string;
  message?: string;
}

export function mapAuthError(error: unknown): AuthErrorKey {
  const e = (error ?? {}) as MaybeAuthError;
  switch (e.code) {
    case 'invalid_credentials':
      return 'auth.errors.invalidCredentials';
    case 'email_not_confirmed':
      return 'auth.errors.emailNotConfirmed';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
    case 'over_sms_send_rate_limit':
      return 'auth.errors.rateLimited';
    case 'weak_password':
      return 'auth.errors.weakPassword';
  }
  if (e.status === 429) return 'auth.errors.rateLimited';
  if (e.name === 'AuthRetryableFetchError' || e.message === 'Network request failed') {
    return 'auth.errors.network';
  }
  return 'auth.errors.unknown';
}

/** Servis katmanı sonucu: başarı veya çevrilebilir hata anahtarı. */
export type Result<T = void> = { ok: true; data: T } | { ok: false; error: AuthErrorKey };
