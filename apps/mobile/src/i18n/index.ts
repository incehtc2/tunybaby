import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import tr from './locales/tr';

/**
 * i18n (spec §16.3). Başlangıç dili Türkçe; İngilizce sonraki sürümde eklenecek (spec §0).
 * Doğrulama şemaları hata mesajı olarak anahtar döndürür (ör. "validation.email"); `t(key)` ile çevrilir.
 */
export const defaultNS = 'translation';
export const resources = { tr: { translation: tr } } as const;

void i18n.use(initReactI18next).init({
  resources,
  lng: 'tr',
  fallbackLng: 'tr',
  defaultNS,
  interpolation: { escapeValue: false }, // React zaten kaçışlar
});

export default i18n;
