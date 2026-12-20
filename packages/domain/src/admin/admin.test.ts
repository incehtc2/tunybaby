import { describe, expect, it } from 'vitest';
import {
  accessibleSections,
  availableOrderActions,
  availableReturnActions,
  bannerFormSchema,
  buildSku,
  canAccess,
  canDo,
  couponFormSchema,
  csvCell,
  dbErrorKey,
  missingVariants,
  parseCsv,
  parseDashboardRange,
  parseStockCsv,
  productCode,
  shipOrderSchema,
  SKU_PATTERN,
  skuToken,
  storeSettingsSchema,
  toCsv,
} from './admin';

describe('rol erişimi', () => {
  it('depo yalnızca dashboard, sipariş, iade ve stok görür', () => {
    expect(accessibleSections(['warehouse'])).toEqual(['dashboard', 'orders', 'returns', 'stock']);
  });
  it('içerik editörü müşteri verisine erişemez', () => {
    expect(canAccess('customers', ['editor'])).toBe(false);
    expect(canAccess('products', ['editor'])).toBe(true);
  });
  it('rolü olmayan hiçbir bölüme erişemez', () => {
    expect(accessibleSections([])).toEqual([]);
  });
  it('yönetici her bölüme erişir', () => {
    expect(accessibleSections(['admin'])).toHaveLength(13);
  });
  it('işlem yetkileri veritabanı kurallarıyla aynı', () => {
    expect(canDo('shipOrder', ['support'])).toBe(false);
    expect(canDo('cancelOrder', ['support'])).toBe(true);
    expect(canDo('receiveReturn', ['warehouse'])).toBe(true);
    expect(canDo('refundReturn', ['warehouse'])).toBe(false);
  });
});

describe('durum geçişleri', () => {
  it('ödenmiş, hazırlanan sipariş kargoya verilebilir ve iptal edilebilir', () => {
    expect(availableOrderActions({ status: 'preparing', payment_status: 'paid' })).toEqual([
      'shipOrder',
      'cancelOrder',
    ]);
  });
  it('kargodaki sipariş yalnızca teslim edildi olarak işaretlenir', () => {
    expect(availableOrderActions({ status: 'shipped', payment_status: 'paid' })).toEqual([
      'markDelivered',
    ]);
  });
  it('teslim edilmiş siparişte işlem yok', () => {
    expect(availableOrderActions({ status: 'delivered', payment_status: 'paid' })).toEqual([]);
  });
  it('iade adımları sırayla ilerler', () => {
    expect(availableReturnActions('requested')).toEqual(['approve', 'reject']);
    expect(availableReturnActions('in_transit')).toEqual(['mark_received']);
    expect(availableReturnActions('received')).toEqual(['refund']);
    expect(availableReturnActions('refunded')).toEqual([]);
  });
});

describe('SKU', () => {
  it('Türkçe karakterleri sadeleştirir', () => {
    expect(skuToken('Şeftali')).toBe('SEF');
    expect(skuToken('İnci')).toBe('INC');
    expect(skuToken('ök')).toBe('OKX');
  });
  it('şablondaki biçimle uyumlu SKU üretir', () => {
    const sku = buildSku(productCode('organik-pamuk-body'), 'Buz mavisi', '0-3m');
    expect(sku).toBe('TB-ORGANI01-BUZ-0-3M');
    expect(SKU_PATTERN.test(sku)).toBe(true);
  });
  it('matris yalnızca eksik varyantları üretir, beden sırasını korur', () => {
    const colors = [{ id: 'c1', name: 'Krem' }];
    const out = missingVariants(
      'BODY01',
      colors,
      ['6-9m', '0-3m', '3-6m'],
      [{ color_id: 'c1', size: '3-6m', sku: 'TB-BODY01-KRE-3-6M' }],
    );
    expect(out.map((v) => v.sku)).toEqual(['TB-BODY01-KRE-0-3M', 'TB-BODY01-KRE-6-9M']);
  });
  it('aynı kısaltmayı üreten renkler çakışmaz', () => {
    const out = missingVariants(
      'BODY01',
      [
        { id: 'a', name: 'Mavi' },
        { id: 'b', name: 'Mavi çizgili' },
      ],
      ['0-3m'],
      [],
    );
    expect(new Set(out.map((v) => v.sku)).size).toBe(2);
    expect(out.every((v) => SKU_PATTERN.test(v.sku))).toBe(true);
  });
});

describe('stok CSV', () => {
  it('geçerli satırları okur, hatalıları satır numarasıyla bildirir', () => {
    const r = parseStockCsv(
      String.fromCharCode(0xfeff) +
        'sku,stock_qty\nTB-BODY01-MAV-0-3M,12\n\nbad sku,3\nTB-BODY01-MAV-3-6M,-1\nTB-BODY01-MAV-0-3M,4',
    );
    expect(r.items).toEqual([{ sku: 'TB-BODY01-MAV-0-3M', stock_qty: 12 }]);
    expect(r.errors).toEqual([
      { line: 4, message: 'validation.sku' },
      { line: 5, message: 'validation.stockQty' },
      { line: 6, message: 'csv.duplicateSku' },
    ]);
  });
  it('noktalı virgülle ayrılmış (Excel TR) dosyayı da okur', () => {
    expect(parseStockCsv('SKU;STOCK_QTY\ntb-body01-mav-0-3m;5').items).toEqual([
      { sku: 'TB-BODY01-MAV-0-3M', stock_qty: 5 },
    ]);
  });
  it('başlık yoksa reddeder', () => {
    expect(parseStockCsv('a,b\n1,2').errors).toEqual([{ line: 1, message: 'csv.stockHeader' }]);
  });
});

describe('CSV dışa aktarma', () => {
  it('virgül ve tırnakları kaçışlar', () => {
    expect(csvCell('a, "b"')).toBe('"a, ""b"""');
  });
  it('formül enjeksiyonunu etkisizleştirir', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('-12')).toBe('-12');
  });
  it('dizileri noktalı virgülle birleştirir', () => {
    expect(toCsv(['a', 'b'], [{ a: ['x', 'y'], b: null }])).toBe('a,b\nx;y,');
  });
});

describe('formlar', () => {
  it('takip numarasını büyük harfe çevirir ve doğrular', () => {
    expect(shipOrderSchema.parse({ carrier: 'Aras', tracking_no: ' ar123456 ' }).tracking_no).toBe(
      'AR123456',
    );
    expect(shipOrderSchema.safeParse({ carrier: 'Aras', tracking_no: 'a b' }).success).toBe(false);
  });

  const coupon = {
    code: 'hosgeldin10',
    type: 'percent',
    value: '10',
    min_order: '',
    starts_at: '',
    ends_at: '',
    usage_limit: '',
    per_user_limit: '1',
    is_active: 'on',
  };
  it('yüzde kuponunu dönüştürür', () => {
    expect(couponFormSchema.parse(coupon)).toEqual({
      code: 'HOSGELDIN10',
      type: 'percent',
      value: 10,
      min_order_kurus: 0,
      starts_at: null,
      ends_at: null,
      usage_limit: null,
      per_user_limit: 1,
      is_active: true,
    });
  });
  it('sabit tutar kuruşa çevrilir; yüzde 100 üstü reddedilir', () => {
    expect(couponFormSchema.parse({ ...coupon, type: 'fixed', value: '50,00' }).value).toBe(5000);
    expect(couponFormSchema.safeParse({ ...coupon, value: '150' }).success).toBe(false);
  });
  it('bitiş başlangıçtan önce olamaz', () => {
    const r = couponFormSchema.safeParse({
      ...coupon,
      starts_at: '2027-01-10T10:00',
      ends_at: '2027-01-01T10:00',
    });
    expect(r.success).toBe(false);
  });

  const banner = {
    placement: 'home_hero',
    title: '',
    image_url: 'https://cdn.example.com/b.webp',
    image_url_mobile: '',
    alt_text: 'Kış koleksiyonu',
    link_type: 'collection',
    link_target: 'kis-koleksiyonu',
    starts_at: '',
    ends_at: '',
    sort_order: '0',
    is_active: undefined,
  };
  it('banner bağlantısı türe göre doğrulanır', () => {
    expect(bannerFormSchema.parse(banner).link_target).toBe('kis-koleksiyonu');
    expect(bannerFormSchema.safeParse({ ...banner, link_target: 'Kış!' }).success).toBe(false);
    expect(
      bannerFormSchema.safeParse({ ...banner, link_type: 'url', link_target: 'http://x.com' })
        .success,
    ).toBe(false);
    expect(bannerFormSchema.parse({ ...banner, link_type: 'none' }).link_target).toBeNull();
  });

  it('iade süresi yasal 14 günün altına inemez', () => {
    const base = {
      shipping_fee: '49,00',
      free_shipping_threshold: '1000',
      return_window_days: '14',
      low_stock_threshold: '3',
    };
    expect(storeSettingsSchema.parse(base).shipping_fee).toBe(4900);
    expect(storeSettingsSchema.safeParse({ ...base, return_window_days: '7' }).success).toBe(false);
  });
});

describe('yardımcılar', () => {
  it('dashboard aralığı yalnızca izinli değerleri kabul eder', () => {
    expect(parseDashboardRange('7')).toBe(7);
    expect(parseDashboardRange('15')).toBe(30);
    expect(parseDashboardRange(undefined)).toBe(30);
  });
  it('veritabanı hatasını i18n anahtarına çevirir', () => {
    expect(dbErrorKey('order_not_shippable')).toBe('errors.order_not_shippable');
    expect(dbErrorKey('forbidden')).toBe('errors.forbidden');
    expect(dbErrorKey('new row violates row-level security policy')).toBe('errors.forbidden');
    expect(dbErrorKey('duplicate key value violates unique constraint')).toBe('errors.generic');
  });
});

describe('parseCsv', () => {
  const LF = String.fromCharCode(10);
  const CRLF = String.fromCharCode(13, 10);
  it('tırnaklı alanları, kaçışlı tırnağı ve alan içi satır sonunu okur', () => {
    const csv = 'slug,description' + CRLF + 'body,"Yumuşak, ""organik""' + LF + 'body"' + LF + LF;
    const r = parseCsv(csv);
    expect(r.header).toEqual(['slug', 'description']);
    expect(r.rows).toEqual([{ slug: 'body', description: 'Yumuşak, "organik"' + LF + 'body' }]);
  });
  it('noktalı virgül ayracını algılar; eksik hücreler boş olur', () => {
    expect(parseCsv(['a;b;c', '1;2'].join(LF)).rows).toEqual([{ a: '1', b: '2', c: '' }]);
  });
  it('proje şablonunu okur', async () => {
    const { readFileSync } = await import('node:fs');
    const text = readFileSync(
      new URL('../../../../data/templates/products.csv', import.meta.url),
      'utf8',
    );
    const r = parseCsv(text);
    expect(r.rows.length).toBeGreaterThan(0);
    expect(r.rows[0]!.slug).toBe('organik-pamuk-body');
  });
});
