import * as Linking from 'expo-linking';

/**
 * Müşteri hizmetleri bağlantıları. Görünen metinler i18n'de (store.*); burada yalnızca arama / e-posta
 * adresi üretilir. TODO(spec): §13 ticaret ve iletişim bilgileri gerçek değerlerle, tercihen panelden
 * (store_settings) yönetilecek; şimdilik demo.
 */
export function phoneHref(display: string): string {
  const digits = display.replace(/\D/g, '');
  // Türkiye numarası: 0 ile başlıyorsa +90'a çevrilir.
  const e164 = digits.startsWith('0') ? `+90${digits.slice(1)}` : `+${digits}`;
  return `tel:${e164}`;
}

export const mailHref = (email: string) => `mailto:${email}`;

export const openLink = (href: string) => {
  void Linking.openURL(href).catch(() => undefined);
};
