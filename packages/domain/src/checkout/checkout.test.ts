import { describe, expect, it } from 'vitest';
import {
  addLine,
  cartCount,
  MAX_LINE_QTY,
  removeLine,
  setLineQty,
  toOrderItems,
  type CartLine,
} from './cart';
import { addBusinessDays, estimatedDelivery } from './delivery';
import {
  expiryValid,
  formatCardNumber,
  formatExpiry,
  installmentOptions,
  isAllowedInstallment,
  luhnValid,
  TEST_CARDS,
} from './payment';
import { PROVINCES } from './provinces';
import { addressSchema, cardSchema } from './schemas';
import { computeTotals } from './totals';

const line = (variantId: string, unitPriceKurus: number, qty = 1): CartLine => ({
  variantId,
  productId: 'p',
  slug: 's',
  name: 'Ürün',
  colorName: 'Krem',
  colorHex: '#EFE6D8',
  size: '0-3m',
  artKind: 'body',
  unitPriceKurus,
  qty,
});

describe('sepet satırları', () => {
  it('aynı varyant birleşir, stok sınırını aşmaz', () => {
    let c = addLine([], line('v1', 100, 2), 3);
    c = addLine(c, line('v1', 100, 2), 3);
    expect(c).toHaveLength(1);
    expect(c[0]!.qty).toBe(3);
  });

  it('stoğu olmayan varyant eklenmez', () => {
    expect(addLine([], line('v1', 100), 0)).toEqual([]);
  });

  it('satır başına üst sınır', () => {
    expect(addLine([], line('v1', 100, 99))[0]!.qty).toBe(MAX_LINE_QTY);
    expect(setLineQty([line('v1', 100)], 'v1', 50)[0]!.qty).toBe(MAX_LINE_QTY);
  });

  it('adet 0 → satır silinir; sayaç', () => {
    const c = [line('v1', 100, 2), line('v2', 100, 3)];
    expect(setLineQty(c, 'v1', 0)).toHaveLength(1);
    expect(removeLine(c, 'v2')).toHaveLength(1);
    expect(cartCount(c)).toBe(5);
  });

  it('sunucuya fiyat gönderilmez', () => {
    expect(toOrderItems([line('v1', 999, 2)])).toEqual([{ variant_id: 'v1', qty: 2 }]);
  });
});

describe('toplamlar (spec §18: 1000 TL eşik, 49 TL kargo)', () => {
  it('eşik altı kargo eklenir', () => {
    expect(computeTotals([line('a', 34_990, 2)], null)).toEqual({
      subtotal: 69_980,
      discount: 0,
      shipping: 4_900,
      grandTotal: 74_880,
    });
  });

  it('eşik üstü kargo ücretsiz', () => {
    expect(computeTotals([line('a', 50_000, 2)], null).shipping).toBe(0);
  });

  it('yüzde indirim aşağı yuvarlanır; eşik indirim sonrası tutara uygulanır', () => {
    const t = computeTotals([line('a', 100_001)], { type: 'percent', value: 10 });
    expect(t.discount).toBe(10_000);
    expect(t.shipping).toBe(4_900); // 90.001 < 100.000
    expect(t.grandTotal).toBe(100_001 - 10_000 + 4_900);
  });

  it('sabit indirim ara toplamı aşamaz', () => {
    expect(computeTotals([line('a', 5_000)], { type: 'fixed', value: 10_000 }).discount).toBe(
      5_000,
    );
  });

  it('kargo bedava kuponu', () => {
    expect(computeTotals([line('a', 10_000)], { type: 'free_shipping', value: 0 }).shipping).toBe(
      0,
    );
  });

  it('boş sepet sıfır', () => {
    expect(computeTotals([], null).grandTotal).toBe(0);
  });
});

describe('ödeme yardımcıları', () => {
  it('tüm test kartları Luhn geçerli', () => {
    for (const c of TEST_CARDS) expect(luhnValid(c.number)).toBe(true);
  });
  it('Luhn hatalı numara reddedilir', () => {
    expect(luhnValid('5528790000000009')).toBe(false);
    expect(luhnValid('1234')).toBe(false);
  });
  it('biçimlendirme', () => {
    expect(formatCardNumber('5528790000000008')).toBe('5528 7900 0000 0008');
    expect(formatExpiry('1229')).toBe('12/29');
  });
  it('son kullanma tarihi', () => {
    const now = new Date(2026, 11, 20);
    expect(expiryValid('12/26', now)).toBe(true);
    expect(expiryValid('11/26', now)).toBe(false);
    expect(expiryValid('13/30', now)).toBe(false);
  });
  it('taksit seçenekleri tutara göre', () => {
    expect(installmentOptions(40_000).map((o) => o.count)).toEqual([1]);
    expect(installmentOptions(120_000).map((o) => o.count)).toEqual([1, 3, 6]);
    expect(installmentOptions(100_000)[2]).toEqual({
      count: 6,
      monthlyKurus: 16_667,
      totalKurus: 100_000,
    });
    expect(isAllowedInstallment(40_000, 3)).toBe(false);
  });
});

describe('kart ve adres şemaları', () => {
  it('geçerli kart', () => {
    const r = cardSchema.parse({
      holder: 'Deniz Demo',
      number: '5528 7900 0000 0008',
      expiry: '12/30',
      cvc: '123',
    });
    expect(r.number).toBe('5528790000000008');
  });
  it('adres: il listede olmalı, telefon E.164', () => {
    const r = addressSchema.parse({
      title: 'Ev',
      fullName: 'Deniz Demo',
      phone: '0532 123 45 67',
      city: 'İstanbul',
      district: 'Kadıköy',
      addressLine: 'Demo Sokak No: 1 Daire: 2',
    });
    expect(r.phone).toBe('+905321234567');
    expect(addressSchema.safeParse({ ...r, city: 'Atlantis' }).success).toBe(false);
  });
  it('81 il', () => {
    expect(new Set(PROVINCES).size).toBe(81);
  });
});

describe('teslim tarihi', () => {
  it('hafta sonu atlanır', () => {
    // 2026-12-18 Cuma → +2 iş günü = Salı 22 Aralık
    expect(addBusinessDays(new Date(2026, 11, 18), 2).getDate()).toBe(22);
    const e = estimatedDelivery(new Date(2026, 11, 18));
    expect(e.to.getDate()).toBe(24);
  });
});
