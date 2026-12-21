/**
 * Renk token'ları (spec §6.2). Stil: sıcak krem keten zemin + şampanya/koyu altın (Gemini stil kılavuzu). Bileşenler ham hex kullanmaz; yalnızca bu anahtarları kullanır.
 * Gerekçe ve kontrast tablosu: docs/faz-0/01-marka-kimligi.md
 */

export interface ColorTokens {
  // Marka
  primary: string; // dolgu (buton zemini, seçili çip). Üzerine metin olarak `onPrimary` gelir.
  primaryHover: string;
  primarySubtle: string; // çok açık vurgu zemini
  primaryStrong: string; // metin, bağlantı, ikon, odak çerçevesi
  onPrimary: string;
  /** Koyu altın: süs, ikon, ayraç, büyük başlık detayı. Normal metin için KULLANILMAZ (yalnız ≥ 3:1). */
  accent: string;
  // Nötr (kağıt)
  background: string;
  surface: string;
  surfaceRaised: string;
  border: string; // dekoratif ayraç
  borderStrong: string; // input / seçilebilir öğe çerçevesi (≥ 3:1)
  // Metin
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  textInverse: string;
  // Durum (metin + arka plan)
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  error: string;
  errorBg: string;
  info: string;
  infoBg: string;
  // Fiyat
  price: string;
  priceSale: string;
  priceOld: string;
  // Stok
  stockOk: string;
  stockLow: string;
  stockOut: string;
  // Diğer
  skeleton: string;
  skeletonHighlight: string;
  overlay: string;
  focusRing: string;
  /** Koyu temada ürün fotoğrafının arkasındaki yumuşatılmış zemin (spec §6.2). */
  imageBackdrop: string;
  /** Ana sayfa üst çubuğu: koyu zemin üzerinde şampanya altın logo ve ikonlar (kabartma altın etkisi). */
  brandBar: string;
  onBrandBar: string;
}

export const lightColors: ColorTokens = {
  primary: '#C4A468',
  primaryHover: '#B8975A',
  primarySubtle: '#F1E6CF',
  primaryStrong: '#7A5A22',
  onPrimary: '#2B241B',
  accent: '#A27D45',

  background: '#F7F2EA',
  surface: '#EFE7DA',
  surfaceRaised: '#FBF8F3',
  border: '#E4D9C6',
  borderStrong: '#877C6A',

  textPrimary: '#2B241B',
  textSecondary: '#5F5547',
  textTertiary: '#6E6354',
  textInverse: '#FBF8F3',

  success: '#2A6B44',
  successBg: '#E6F0E4',
  warning: '#875400',
  warningBg: '#F8EBD3',
  error: '#A8321F',
  errorBg: '#F9E6E0',
  info: '#7A5A22',
  infoBg: '#F1E6CF',

  price: '#2B241B',
  priceSale: '#A8321F',
  priceOld: '#6E6354',

  stockOk: '#2A6B44',
  stockLow: '#875400',
  stockOut: '#6E6354',

  skeleton: '#EAE1D2',
  skeletonHighlight: '#F3EDE3',
  overlay: 'rgba(43, 36, 27, 0.48)',
  focusRing: '#7A5A22',
  imageBackdrop: '#F3EDE3',
  brandBar: '#2B241B',
  onBrandBar: '#C4A468',
};

export const darkColors: ColorTokens = {
  primary: '#C9A35E',
  primaryHover: '#D6B373',
  primarySubtle: '#2E2619',
  primaryStrong: '#DDBF85',
  onPrimary: '#1A1612',
  accent: '#C9A35E',

  background: '#1A1612',
  surface: '#221D18',
  surfaceRaised: '#2A241E',
  border: '#3A3229',
  borderStrong: '#8A7F6F',

  textPrimary: '#F1EADD',
  textSecondary: '#C2B6A3',
  textTertiary: '#AFA390',
  textInverse: '#1A1612',

  success: '#86C99A',
  successBg: '#1C2A20',
  warning: '#E6B862',
  warningBg: '#2E2515',
  error: '#F0907F',
  errorBg: '#33211D',
  info: '#DDBF85',
  infoBg: '#2E2619',

  price: '#F1EADD',
  priceSale: '#F0907F',
  priceOld: '#AFA390',

  stockOk: '#86C99A',
  stockLow: '#E6B862',
  stockOut: '#AFA390',

  skeleton: '#2A241E',
  skeletonHighlight: '#3A3229',
  overlay: 'rgba(0, 0, 0, 0.6)',
  focusRing: '#DDBF85',
  // Koyu temada saf beyaz ürün zemini göz yorar; hafif kırık ton kullanılır.
  imageBackdrop: '#E3DACB',
  brandBar: '#0F0C09',
  onBrandBar: '#C9A35E',
};

export type ColorScheme = 'light' | 'dark';
export type ColorToken = keyof ColorTokens;

export const colors: Record<ColorScheme, ColorTokens> = { light: lightColors, dark: darkColors };
