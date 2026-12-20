import { describe, expect, it } from 'vitest';
import {
  activeChips,
  countActiveFilters,
  EMPTY_FILTERS,
  parseCatalogParams,
  removeChip,
  serializeCatalogParams,
  toggleInList,
  type CatalogQuery,
} from './filters';
import {
  colorDots,
  defaultColorId,
  favoritesToUpload,
  fitSummary,
  productBadges,
  pushRecent,
  sizeOptionsForColor,
  stockState,
  type VariantLite,
} from './product-rules';
import { normalizeTr } from './search-normalize';

describe('normalizeTr', () => {
  it.each([
    ['Şapka', 'sapka'],
    ['İPEK', 'ipek'],
    ['ılık', 'ilik'],
    ['  Organik   Pamuk  ', 'organik pamuk'],
    ['ÇÖĞÜ', 'cogu'],
  ])('%s → %s', (a, b) => expect(normalizeTr(a)).toBe(b));
});

describe('filtreler', () => {
  it('toggle ekler ve kaldırır', () => {
    const a = toggleInList(EMPTY_FILTERS, 'sizes', '3-6m');
    expect(a.sizes).toEqual(['3-6m']);
    expect(toggleInList(a, 'sizes', '3-6m').sizes).toEqual([]);
  });

  it('aktif filtre sayısı ve çipler', () => {
    const f = { ...EMPTY_FILTERS, sizes: ['0-3m' as const], priceMax: 50_000, onSale: true };
    expect(countActiveFilters(f)).toBe(3);
    const chips = activeChips(f);
    expect(chips.map((c) => c.kind)).toEqual(['size', 'price', 'onSale']);
    expect(removeChip(f, chips[1]!)).toMatchObject({ priceMin: null, priceMax: null });
  });
});

describe('URL parametreleri', () => {
  const q: CatalogQuery = {
    categorySlug: 'kiz-bebek',
    collectionSlug: null,
    q: 'body',
    sort: 'price_asc',
    filters: {
      ...EMPTY_FILTERS,
      sizes: ['0-3m', '3-6m'],
      colors: ['pink'],
      safety: ['organic'],
      priceMin: 10_000,
      priceMax: 50_000,
      inStock: true,
    },
  };

  it('gidiş-dönüş aynı sorguyu verir', () => {
    expect(parseCatalogParams(serializeCatalogParams(q))).toEqual(q);
  });

  it('varsayılan değerler URL’e yazılmaz', () => {
    expect(
      serializeCatalogParams({
        categorySlug: null,
        collectionSlug: null,
        q: null,
        sort: 'newest',
        filters: EMPTY_FILTERS,
      }),
    ).toEqual({});
  });

  it('geçersiz değerler atılır (derin bağlantı güvenliği)', () => {
    const p = parseCatalogParams({
      category: '../etc',
      sizes: '0-3m,99y,<script>',
      sort: 'drop table',
      min: '-5',
      sale: 'evet',
    });
    expect(p.categorySlug).toBeNull();
    expect(p.filters.sizes).toEqual(['0-3m']);
    expect(p.sort).toBe('newest');
    expect(p.filters.priceMin).toBeNull();
    expect(p.filters.onSale).toBe(false);
  });

  it('ters fiyat aralığı düzeltilir', () => {
    const p = parseCatalogParams({ min: '50000', max: '10000' });
    expect([p.filters.priceMin, p.filters.priceMax]).toEqual([10_000, 50_000]);
  });
});

describe('stok ve rozetler (spec §5.3)', () => {
  const now = new Date('2026-12-20T00:00:00Z');
  it.each([
    [0, 'out'],
    [3, 'low'],
    [4, 'ok'],
  ] as const)('stok %d → %s', (qty, kind) => expect(stockState(qty).kind).toBe(kind));

  it('tükenen üründe yalnızca Tükendi', () => {
    expect(
      productBadges({ priceKurus: 100, compareAtKurus: 200, totalStock: 0, createdAt: now }, now),
    ).toEqual([{ kind: 'soldOut' }]);
  });

  it('indirim + son adet, en fazla 2 rozet', () => {
    expect(
      productBadges(
        { priceKurus: 74_990, compareAtKurus: 89_990, totalStock: 2, createdAt: now },
        now,
      ),
    ).toEqual([
      { kind: 'sale', percent: 16 },
      { kind: 'lowStock', count: 2 },
    ]);
  });

  it('yeni rozeti 30 gün', () => {
    const old = new Date('2026-10-01T00:00:00Z');
    expect(
      productBadges({ priceKurus: 1, compareAtKurus: null, totalStock: 9, createdAt: old }, now),
    ).toEqual([]);
    expect(
      productBadges({ priceKurus: 1, compareAtKurus: null, totalStock: 9, createdAt: now }, now),
    ).toEqual([{ kind: 'new' }]);
  });

  it('renk noktaları en fazla 4, sonrası +N', () => {
    expect(colorDots([1, 2, 3, 4, 5, 6])).toEqual({ visible: [1, 2, 3, 4], extra: 2 });
  });
});

describe('PDP varyantları', () => {
  const v = (
    id: string,
    colorId: string,
    size: VariantLite['size'],
    stockQty: number,
  ): VariantLite => ({
    id,
    colorId,
    size,
    stockQty,
    isActive: true,
    priceOverrideKurus: null,
  });
  const variants = [
    v('a', 'mavi', '0-3m', 0),
    v('b', 'mavi', '6-9m', 2),
    v('c', 'krem', '0-3m', 5),
  ];

  it('renkteki bedenler tablo sırasında, stok durumuyla', () => {
    expect(sizeOptionsForColor(variants, 'mavi')).toEqual([
      { size: '0-3m', variantId: 'a', stock: { kind: 'out' } },
      { size: '6-9m', variantId: 'b', stock: { kind: 'low', count: 2 } },
    ]);
  });

  it('varsayılan renk stoğu olan ilk renk', () => {
    expect(defaultColorId([{ id: 'yesil' }, { id: 'krem' }], variants)).toBe('krem');
    expect(defaultColorId([{ id: 'yesil' }], variants)).toBe('yesil');
    expect(defaultColorId([], variants)).toBeNull();
  });
});

describe('kalıp özeti', () => {
  it('yetersiz yorumda gösterilmez', () => {
    expect(fitSummary({ small: 1, true_to_size: 2, large: 0 })).toEqual({ kind: 'insufficient' });
  });
  it('baskın kalıp yüzdesi', () => {
    expect(fitSummary({ small: 2, true_to_size: 7, large: 1 })).toEqual({
      kind: 'dominant',
      fit: 'true_to_size',
      percent: 70,
      total: 10,
    });
  });
});

describe('yerel listeler', () => {
  it('pushRecent tekrarsız ve sınırlı', () => {
    expect(pushRecent(['a', 'b', 'c'], 'b', 3)).toEqual(['b', 'a', 'c']);
    expect(pushRecent(['a', 'b', 'c'], 'd', 3)).toEqual(['d', 'a', 'b']);
  });
  it('favori birleştirme yalnızca eksikleri yükler', () => {
    expect(favoritesToUpload(['x', 'y', 'y'], ['y', 'z'])).toEqual(['x']);
  });
});
