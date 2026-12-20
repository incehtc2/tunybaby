/** Boşluk, ölçü, tipografi ve hareket token'ları (spec §6.3, §6.4, §6.6). */

/** 4 px tabanlı grid. */
export const space = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const;
export type SpaceToken = keyof typeof space;

export const layout = {
  /** Ekran kenar boşluğu: küçük telefon 16, büyük telefon 20. */
  gutterCompact: space[4],
  gutterRegular: space[5],
  /** Bu genişlikten itibaren "büyük telefon" sayılır (dp). */
  regularBreakpoint: 390,
  /** Dokunma hedefi alt sınırı: iOS 44 pt, Android 48 dp. Tek değer olarak büyüğü alınır. */
  minTouchTarget: 48,
  productImageAspect: 3 / 4,
} as const;

export const radius = {
  none: 0,
  sm: 6,
  card: 12,
  sheet: 20,
  /** Butonlar tam yuvarlak (marka kararı, docs/faz-0/01-marka-kimligi.md). */
  pill: 999,
} as const;
export type RadiusToken = keyof typeof radius;

export const borderWidth = { hairline: 1, strong: 1.5, focus: 2 } as const;

/** Gövde/arayüz: Montserrat. Başlık: Cormorant Garamond (logodaki zarif serif). */
export const fontFamily = {
  regular: 'Montserrat_400Regular',
  semibold: 'Montserrat_600SemiBold',
  serif: 'CormorantGaramond_600SemiBold',
} as const;

export const fontWeight = { regular: '400', semibold: '600' } as const;

/** Ölçek: 12, 14, 16, 18, 22, 28, 34. */
export const fontSize = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 22,
  '2xl': 28,
  '3xl': 34,
} as const;

export const lineHeight = {
  xs: 16,
  sm: 20,
  md: 24,
  lg: 26,
  xl: 30,
  '2xl': 36,
  '3xl': 42,
} as const;

export type TextVariant =
  | 'display'
  | 'title'
  | 'heading'
  | 'subheading'
  | 'body'
  | 'bodyStrong'
  | 'caption'
  | 'label'
  | 'overline';

export interface TextStyleToken {
  fontFamily: string;
  fontWeight: '400' | '600';
  fontSize: number;
  lineHeight: number;
  letterSpacing?: number;
  textTransform?: 'uppercase' | 'none';
}

const t = (
  size: keyof typeof fontSize,
  weight: 'regular' | 'semibold' | 'serif',
  extra: Partial<TextStyleToken> = {},
): TextStyleToken => ({
  fontFamily: fontFamily[weight],
  fontWeight: fontWeight[weight === 'serif' ? 'semibold' : weight],
  fontSize: fontSize[size],
  lineHeight: lineHeight[size],
  ...extra,
});

export const typography: Record<TextVariant, TextStyleToken> = {
  // Serif başlıklar: Cormorant'ın x-yüksekliği küçük olduğundan bir kademe büyük ve hafif açık aralıklı.
  display: t('3xl', 'serif', { fontSize: 38, lineHeight: 44, letterSpacing: 0.2 }),
  title: t('2xl', 'serif', { fontSize: 32, lineHeight: 38, letterSpacing: 0.2 }),
  heading: t('xl', 'serif', { fontSize: 25, lineHeight: 30 }),
  subheading: t('lg', 'semibold'),
  body: t('md', 'regular'),
  bodyStrong: t('md', 'semibold'),
  caption: t('sm', 'regular'),
  label: t('sm', 'semibold'),
  // Büyük harf yalnızca kısa etiketlerde (beden, rozet) — spec §6.3
  overline: t('xs', 'semibold', { letterSpacing: 1.6, textTransform: 'uppercase' }),
};

export const motion = {
  duration: { fast: 200, base: 250, slow: 300 },
  /** ease-out cubic-bezier (spec §6.1) */
  easing: { out: [0.16, 1, 0.3, 1] as const },
  shimmerDuration: 1400,
} as const;

export const elevation = {
  none: { shadowOpacity: 0, elevation: 0 },
  card: { shadowOpacity: 0.06, shadowRadius: 8, shadowOffsetY: 2, elevation: 2 },
  sheet: { shadowOpacity: 0.12, shadowRadius: 24, shadowOffsetY: -4, elevation: 12 },
} as const;

export const iconSize = { sm: 16, md: 20, lg: 24, xl: 32, hero: 64 } as const;
export const iconStroke = 1.75;
export type IconSizeToken = keyof typeof iconSize;

/** Sabit bileşen ölçüleri (bileşenlerde ham piksel yerine). */
export const control = {
  heightSm: 36,
  heightMd: 48,
  heightLg: 56,
  checkbox: 24,
  colorSwatch: 28,
  progressHeight: 6,
} as const;
