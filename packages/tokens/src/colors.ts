/**
 * Renk token'ları (spec §6.2). Bileşenler ham hex kullanmaz; yalnızca bu anahtarları kullanır.
 * Gerekçe ve kontrast tablosu: docs/faz-0/01-marka-kimligi.md
 */

export interface ColorTokens {
  // Marka
  primary: string; // dolgu (buton zemini, seçili çip). Üzerine metin olarak `onPrimary` gelir.
  primaryHover: string;
  primarySubtle: string; // çok açık vurgu zemini
  primaryStrong: string; // metin, bağlantı, ikon, odak çerçevesi
  onPrimary: string;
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
}

export const lightColors: ColorTokens = {
  primary: '#6FA8C8',
  primaryHover: '#5E98B9',
  primarySubtle: '#E6F0F6',
  primaryStrong: '#2F6F91',
  onPrimary: '#1F1F1F',

  background: '#FFFFFF',
  surface: '#F7F5F2',
  surfaceRaised: '#FFFFFF',
  border: '#E7E3DD',
  borderStrong: '#8C857D',

  textPrimary: '#1F1F1F',
  textSecondary: '#5E5A55',
  textTertiary: '#716B64',
  textInverse: '#FFFFFF',

  success: '#2A7148',
  successBg: '#E7F3EC',
  warning: '#8A5A00',
  warningBg: '#FBF1DD',
  error: '#B3261E',
  errorBg: '#FBE9E7',
  info: '#2F6F91',
  infoBg: '#E6F0F6',

  price: '#1F1F1F',
  priceSale: '#B3261E',
  priceOld: '#716B64',

  stockOk: '#2A7148',
  stockLow: '#8A5A00',
  stockOut: '#716B64',

  skeleton: '#EEEBE6',
  skeletonHighlight: '#F7F5F2',
  overlay: 'rgba(20, 24, 27, 0.48)',
  focusRing: '#2F6F91',
  imageBackdrop: '#F7F5F2',
};

export const darkColors: ColorTokens = {
  primary: '#6FA8C8',
  primaryHover: '#86B7D2',
  primarySubtle: '#1E2D36',
  primaryStrong: '#9CC6DD',
  onPrimary: '#14181B',

  background: '#14181B',
  surface: '#1C2125',
  surfaceRaised: '#242A2F',
  border: '#2E353B',
  borderStrong: '#7D858C',

  textPrimary: '#ECEAE6',
  textSecondary: '#B6B0A8',
  textTertiary: '#A9A39B',
  textInverse: '#14181B',

  success: '#81C995',
  successBg: '#1B2B21',
  warning: '#E8B45A',
  warningBg: '#2E2615',
  error: '#F28B82',
  errorBg: '#33201F',
  info: '#9CC6DD',
  infoBg: '#1E2D36',

  price: '#ECEAE6',
  priceSale: '#F28B82',
  priceOld: '#A9A39B',

  stockOk: '#81C995',
  stockLow: '#E8B45A',
  stockOut: '#A9A39B',

  skeleton: '#242A2F',
  skeletonHighlight: '#2E353B',
  overlay: 'rgba(0, 0, 0, 0.6)',
  focusRing: '#9CC6DD',
  // Koyu temada saf beyaz ürün zemini göz yorar; hafif kırık ton kullanılır.
  imageBackdrop: '#D9D5CF',
};

export type ColorScheme = 'light' | 'dark';
export type ColorToken = keyof ColorTokens;

export const colors: Record<ColorScheme, ColorTokens> = { light: lightColors, dark: darkColors };
