import { buildCategoryTree, parseCards } from './types';

const row = {
  id: 'p1',
  slug: 'organik-pamuk-body',
  name: 'Organik pamuk body',
  brand: null,
  category_slug: 'unisex-bebek-body',
  art_kind: 'body',
  price_kurus: 34990,
  compare_at_kurus: null,
  discount_percent: null,
  created_at: '2026-12-15T00:00:00Z',
  image_url: null,
  image_alt: null,
  blurhash: null,
  colors: [{ id: 'c1', name: 'Buz mavisi', hex: '#CFE3EE' }],
  color_count: 1,
  sizes: ['0-3m', '3-6m'],
  sizes_in_stock: ['0-3m'],
  total_stock: 12,
  rating_avg: '4.7', // numeric sütun PostgREST'ten metin gelebilir
  rating_count: 7,
  is_demo: true,
};

describe('parseCards', () => {
  it('görünüm satırını temiz tipe çevirir, varsayılanları atar', () => {
    const [c] = parseCards([row]);
    expect(c).toMatchObject({
      brand: 'Tuny Baby',
      discount_percent: 0,
      rating_avg: 4.7,
      art_kind: 'body',
    });
  });

  it('bilinmeyen çizim türü güvenli varsayılana düşer', () => {
    expect(parseCards([{ ...row, art_kind: 'roket' }])[0]?.art_kind).toBe('body');
  });

  it('bozuk satır listeyi düşürmez, atlanır', () => {
    expect(
      parseCards([row, { ...row, id: null }, { ...row, id: 'p2', sizes: ['99y'] }]),
    ).toHaveLength(1);
  });
});

describe('buildCategoryTree', () => {
  it('ebeveyn-çocuk ilişkisi ve sıralama', () => {
    const tree = buildCategoryTree([
      { id: 'b', parentId: null, slug: 'erkek', name: 'Erkek', icon: null, sortOrder: 20 },
      { id: 'a', parentId: null, slug: 'kiz', name: 'Kız', icon: null, sortOrder: 10 },
      { id: 'a2', parentId: 'a', slug: 'kiz-elbise', name: 'Elbise', icon: null, sortOrder: 50 },
      { id: 'a1', parentId: 'a', slug: 'kiz-body', name: 'Body', icon: null, sortOrder: 10 },
      { id: 'x', parentId: 'yok', slug: 'yetim', name: 'Yetim', icon: null, sortOrder: 99 },
    ]);
    expect(tree.map((n) => n.slug)).toEqual(['kiz', 'erkek', 'yetim']);
    expect(tree[0]!.children.map((n) => n.slug)).toEqual(['kiz-body', 'kiz-elbise']);
  });
});
