import { describe, expect, it } from 'vitest';
import { ageInMonths, recommendSize } from './recommend';
import { nextSize, SIZE_CHART, SIZE_CODES } from './size-chart';

describe('SIZE_CHART', () => {
  it('kodlar ve tablo aynı sırada', () => {
    expect(SIZE_CHART.map((s) => s.code)).toEqual([...SIZE_CODES]);
  });
  it('boy aralıkları artan sırada', () => {
    for (let i = 1; i < SIZE_CHART.length; i++) {
      expect(SIZE_CHART[i]!.heightCm.min).toBeGreaterThanOrEqual(SIZE_CHART[i - 1]!.heightCm.min);
    }
  });
});

describe('recommendSize: boy ile', () => {
  it.each([
    [53, '0-3m'],
    [60, '3-6m'],
    [70, '6-9m'],
    [95, '2-3y'],
  ] as const)('%d cm → %s (exact)', (h, size) => {
    expect(recommendSize({ heightCm: h })).toEqual({ size, basis: 'exact', confidence: 'high' });
  });

  it('sınır değer üst bedene gider (56 cm → 3–6 ay)', () => {
    expect(recommendSize({ heightCm: 56 })?.size).toBe('3-6m');
  });

  it('TODO(spec) 62–68 boşluğunda üst beden, orta güven', () => {
    expect(recommendSize({ heightCm: 65 })).toEqual({
      size: '6-9m',
      basis: 'between',
      confidence: 'medium',
    });
  });

  it('tablo dışı: en yakın uç, düşük güven', () => {
    expect(recommendSize({ heightCm: 45 })).toMatchObject({ size: '0-3m', basis: 'outOfRange' });
    expect(recommendSize({ heightCm: 104 })).toMatchObject({ size: '2-3y', basis: 'outOfRange' });
  });

  it('boy varken kilo yok sayılır', () => {
    expect(recommendSize({ heightCm: 53, weightKg: 14 })?.size).toBe('0-3m');
  });
});

describe('recommendSize: boy yoksa', () => {
  it('kilo ile', () => {
    expect(recommendSize({ weightKg: 8 })).toMatchObject({ size: '6-9m', basis: 'weightOnly' });
  });
  it('kilo örtüşmesinde üst beden (10 kg → 12–18 ay)', () => {
    expect(recommendSize({ weightKg: 10 })?.size).toBe('12-18m');
  });
  it('yaş ile', () => {
    expect(recommendSize({ ageMonths: 14 })).toMatchObject({ size: '12-18m', basis: 'ageOnly' });
  });
  it('geçersiz girdi → null', () => {
    expect(recommendSize({})).toBeNull();
    expect(recommendSize({ heightCm: 0, weightKg: Number.NaN })).toBeNull();
  });
});

describe('yardımcılar', () => {
  it('nextSize', () => {
    expect(nextSize('0-3m')).toBe('3-6m');
    expect(nextSize('2-3y')).toBeNull();
  });
  it('ageInMonths yalnızca ay/yıl ile hesaplar', () => {
    expect(ageInMonths(2025, 6, new Date(2026, 11, 20))).toBe(18);
    expect(ageInMonths(2027, 1, new Date(2026, 11, 20))).toBe(0);
  });
});
