import { describe, expect, it } from 'vitest';
import { discountPercent, formatMoney, kurus, parseTry } from './money';
import { freeShippingProgress, shippingFee } from './shipping';

describe('parseTry', () => {
  it.each([
    ['349.90', 34_990],
    ['349,9', 34_990],
    ['1000', 100_000],
    [0.1 + 0.2, 30],
  ] as const)('%s → %d kuruş', (input, expected) => {
    expect(parseTry(input)).toBe(expected);
  });
  it.each(['-1', 'abc', '1.234', ''])('geçersiz: %s', (input) => {
    expect(() => parseTry(input)).toThrow();
  });
});

describe('kurus', () => {
  it('ondalık veya negatif değeri reddeder', () => {
    expect(() => kurus(1.5)).toThrow();
    expect(() => kurus(-1)).toThrow();
  });
});

describe('formatMoney', () => {
  it('Türk lirası biçimi', () => {
    // Intl boşluk karakteri ortamdan ortama değişebildiği için normalize edilir.
    expect(formatMoney(34_990).replace(/\s/g, ' ')).toBe('₺349,90');
    expect(formatMoney(123_456_78).replace(/\s/g, ' ')).toBe('₺123.456,78');
  });
});

describe('discountPercent', () => {
  it('aşağı yuvarlar', () => {
    expect(discountPercent(74_990, 89_990)).toBe(16);
  });
  it('geçerli indirim yoksa null', () => {
    expect(discountPercent(100, null)).toBeNull();
    expect(discountPercent(100, 100)).toBeNull();
    expect(discountPercent(100, 90)).toBeNull();
  });
});

describe('kargo (spec §18)', () => {
  it('eşik altı 49 TL', () => {
    expect(shippingFee(99_999)).toBe(4_900);
  });
  it('tam eşikte ücretsiz', () => {
    expect(shippingFee(100_000)).toBe(0);
  });
  it('boş sepet 0', () => {
    expect(shippingFee(0)).toBe(0);
  });
  it('ilerleme', () => {
    expect(freeShippingProgress(25_000)).toEqual({
      ratio: 0.25,
      remaining: 75_000,
      unlocked: false,
    });
    expect(freeShippingProgress(150_000)).toEqual({ ratio: 1, remaining: 0, unlocked: true });
  });
});
