/**
 * Girişten sonra dönülecek yol (ör. ödeme adımı). Yalnızca uygulama içi göreli yollar kabul edilir
 * (spec §9: derin bağlantı parametreleri doğrulanır): dış adres, şema veya giriş ekranlarının kendisi olamaz.
 */
const ALLOWED = /^\/[A-Za-z0-9_\-/]*$/;
const AUTH_PATHS = ['/sign-in', '/sign-up', '/forgot-password'];

export function safeRedirect(value: unknown): string | null {
  const v = Array.isArray(value) ? value[0] : value;
  if (typeof v !== 'string' || v.length > 200) return null;
  if (!ALLOWED.test(v) || v.startsWith('//')) return null;
  if (AUTH_PATHS.some((p) => v === p || v.startsWith(`${p}/`))) return null;
  return v;
}

/** Ödeme adımı girişi zorunlu tutar (karar: 2026-12-21). */
export const CHECKOUT_PATH = '/checkout';
