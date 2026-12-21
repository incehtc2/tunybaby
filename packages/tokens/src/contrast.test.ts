import { describe, expect, it } from 'vitest';
import { colors, type ColorScheme, type ColorToken } from './colors';
import { contrastRatio, WCAG_AA } from './contrast';

type Pair = [fg: ColorToken, bg: ColorToken, min: number];

/**
 * Arayüzde gerçekten yan yana gelen renk çiftleri. Yeni bir kombinasyon kullanılırsa buraya eklenir.
 * Spec §6.2: normal metin ≥ 4.5:1, büyük metin / ikon / UI sınırı ≥ 3:1.
 */
const pairs: Pair[] = [
  ['textPrimary', 'background', WCAG_AA.text],
  ['textPrimary', 'surface', WCAG_AA.text],
  ['textSecondary', 'background', WCAG_AA.text],
  ['textSecondary', 'surface', WCAG_AA.text],
  ['textTertiary', 'background', WCAG_AA.text],
  ['textTertiary', 'surface', WCAG_AA.text],
  ['onPrimary', 'primary', WCAG_AA.text],
  ['onPrimary', 'primaryHover', WCAG_AA.text],
  ['primaryStrong', 'background', WCAG_AA.text],
  ['primaryStrong', 'surface', WCAG_AA.text],
  ['primaryStrong', 'primarySubtle', WCAG_AA.text],
  ['textInverse', 'textPrimary', WCAG_AA.text],
  ['success', 'successBg', WCAG_AA.text],
  ['warning', 'warningBg', WCAG_AA.text],
  ['error', 'errorBg', WCAG_AA.text],
  ['info', 'infoBg', WCAG_AA.text],
  ['error', 'background', WCAG_AA.text],
  ['priceSale', 'background', WCAG_AA.text],
  ['priceSale', 'surface', WCAG_AA.text],
  ['priceOld', 'background', WCAG_AA.text],
  ['stockOk', 'background', WCAG_AA.text],
  ['stockLow', 'background', WCAG_AA.text],
  ['stockOut', 'background', WCAG_AA.text],
  ['borderStrong', 'background', WCAG_AA.ui],
  ['borderStrong', 'surface', WCAG_AA.ui],
  ['focusRing', 'background', WCAG_AA.ui],
  ['onBrandBar', 'brandBar', WCAG_AA.text],
  ['accent', 'background', WCAG_AA.ui],
  ['accent', 'surface', WCAG_AA.ui],
];

describe.each<ColorScheme>(['light', 'dark'])('%s tema kontrastı', (scheme) => {
  const c = colors[scheme];
  it.each(pairs)('%s / %s ≥ %d:1', (fg, bg, min) => {
    expect(contrastRatio(c[fg], c[bg])).toBeGreaterThanOrEqual(min);
  });
});

describe('contrastRatio', () => {
  it('siyah/beyaz 21:1', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
  });
  it('şampanya altının kremde metin olarak kullanılamayacağını belgeler', () => {
    expect(contrastRatio('#C4A468', '#F7F2EA')).toBeLessThan(WCAG_AA.text);
  });
});
