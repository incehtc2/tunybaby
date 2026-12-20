import 'i18next';
import type { defaultNS, resources } from './index';

// Anahtarlar tip güvenli: olmayan bir anahtar `t()` içinde derleme hatası verir.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: typeof defaultNS;
    resources: (typeof resources)['tr'];
  }
}
