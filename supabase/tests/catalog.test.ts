import type { PGlite } from '@electric-sql/pglite';
import { normalizeTr } from '@tuny/domain';
import { beforeAll, describe, expect, it } from 'vitest';
import { anon, as, createSeededDb } from './harness';

let db: PGlite;
beforeAll(async () => {
  db = await createSeededDb();
});

const slugs = (rows: { slug: string }[]) => rows.map((r) => r.slug);

describe('tr_normalize ↔ normalizeTr (aynı kural iki yerde)', () => {
  it.each(['Şapka', 'İPEK ılık', '  Organik   Pamuk ', 'ÇÖĞÜ şÜ', 'Kapüşonlu Tulum'])(
    '%s',
    async (s) => {
      const r = await db.query<{ v: string }>('select tr_normalize($1) as v', [s]);
      expect(r.rows[0]!.v).toBe(normalizeTr(s));
    },
  );
});

describe('search_products (spec §5.4)', () => {
  const search = (q: string) =>
    as(db, anon, async (tx) =>
      slugs((await tx.query<{ slug: string }>('select slug from search_products($1)', [q])).rows),
    );

  it('Türkçe karakterden bağımsız: "sapka" = "ŞAPKA", adı eşleşen önce', async () => {
    const a = await search('sapka');
    expect(a[0]).toBe('orgu-sapka');
    expect(await search('ŞAPKA')).toEqual(a);
  });

  it.each([
    ['pjama', 'bulutlu-pijama'],
    ['tulmu', 'kapusonlu-tulum'],
    ['hirka', 'orgu-hirka'],
  ])('yazım hatası toleransı: %s → %s', async (q, expected) => {
    expect(await search(q)).toContain(expected);
  });

  it('boş sorgu sonuç döndürmez', async () => {
    expect(await search('   ')).toEqual([]);
  });

  it('sonuç kümesi product_cards satırıdır; filtre zincirlenebilir', async () => {
    const rows = await as(
      db,
      anon,
      async (tx) =>
        (
          await tx.query<{ slug: string }>(
            `select slug from search_products('pijama') where total_stock > 0`,
          )
        ).rows,
    );
    expect(slugs(rows)).not.toContain('bulutlu-pijama'); // tükenmiş
  });
});

describe('search_suggestions', () => {
  it('kategori etiketleri üst kategoriyle ayrışır, ürünler de gelir', async () => {
    const r = await as(
      db,
      anon,
      async (tx) =>
        (
          await tx.query<{ s: { kind: string; label: string }[] }>(
            `select search_suggestions('pija') as s`,
          )
        ).rows[0]!.s,
    );
    expect(r.filter((x) => x.kind === 'category').map((x) => x.label)).toContain(
      'Kız bebek · Pijama',
    );
    expect(r.some((x) => x.kind === 'product')).toBe(true);
    expect(r.length).toBeLessThanOrEqual(8);
  });
});

describe('product_cards', () => {
  it('üst kategori, alt kategorilerdeki ürünleri de kapsar', async () => {
    const r = await as(
      db,
      anon,
      async (tx) =>
        (
          await tx.query<{ slug: string }>(
            `select slug from product_cards where category_ids @> array[(select id from categories where slug = 'kiz-bebek')]`,
          )
        ).rows,
    );
    expect(slugs(r).sort()).toEqual([
      'citcitli-body-uclu-pudra',
      'firfir-yakali-tulum',
      'fistolu-elbise',
      'kapitone-mont-pudra',
      'muslin-gomlek-etek',
      'orgu-hirka',
    ]);
  });

  it('pasif ürün kart görünümünde de gizli (security_invoker)', async () => {
    await db.query(`update products set is_active = false where slug = 'bayram-seti'`);
    const r = await as(
      db,
      anon,
      async (tx) => (await tx.query(`select 1 from product_cards where slug = 'bayram-seti'`)).rows,
    );
    expect(r).toEqual([]);
    await db.query(`update products set is_active = true where slug = 'bayram-seti'`);
  });

  it('indirim oranı domain kuralıyla aynı (aşağı yuvarlama)', async () => {
    const r = await db.query<{ discount_percent: number }>(
      `select discount_percent from product_cards where slug = 'kapusonlu-tulum'`,
    );
    expect(r.rows[0]!.discount_percent).toBe(16); // 749,90 / 899,90
  });

  it('tükenmiş ve son adet ürün örnekleri var (rozet demosu)', async () => {
    const r = await db.query<{ slug: string; total_stock: number }>(
      `select slug, total_stock from product_cards where slug in ('bulutlu-pijama', 'orgu-hirka') order by slug`,
    );
    expect(r.rows).toEqual([
      { slug: 'bulutlu-pijama', total_stock: 0 },
      { slug: 'orgu-hirka', total_stock: 2 },
    ]);
  });

  it('renk ailesi ve stoktaki bedenler filtrelenebilir', async () => {
    const r = await db.query<{ n: number }>(
      `select count(*)::int as n from product_cards where color_families && '{pink}' and sizes_in_stock && '{3-6m}'::size_code[]`,
    );
    expect(r.rows[0]!.n).toBeGreaterThan(0);
  });
});

describe('product_review_stats', () => {
  it('dağılım ve kalıp sayıları', async () => {
    const r = await as(
      db,
      anon,
      async (tx) =>
        (
          await tx.query<Record<string, number>>(
            `select review_count, fit_true, fit_large, fit_small from product_review_stats
           where product_id = (select id from products where slug = 'organik-pamuk-body')`,
          )
        ).rows[0],
    );
    expect(r).toEqual({ review_count: 7, fit_true: 5, fit_large: 1, fit_small: 1 });
  });
});
