import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SIZE_CODES } from '@tuny/domain';
import { describe, expect, it } from 'vitest';
import { anon, as, createDb } from './harness';

describe('seed.sql', () => {
  it('migration sonrası hatasız uygulanır ve anonim kullanıcıya katalog görünür', async () => {
    const db = await createDb();
    await db.exec(readFileSync(fileURLToPath(new URL('../seed.sql', import.meta.url)), 'utf8'));

    const res = await as(db, anon, async (tx) => ({
      roots: (await tx.query('select slug from categories where parent_id is null')).rows.length,
      products: (await tx.query('select slug from products')).rows.length,
      inStock: (await tx.query('select sku from product_variants where stock_qty > 0')).rows.length,
    }));
    expect(res.roots).toBe(8);
    // 34 demo ürünün yalnızca fotoğraflı 15'i yayında; anonim kullanıcı taslakları görmez (RLS).
    expect(res.products).toBe(15);
    expect(res.inStock).toBeGreaterThan(50);
  });

  it('veritabanı beden enum’u domain paketiyle birebir aynı', async () => {
    const db = await createDb();
    const r = await db.query<{ v: string }>(
      `select unnest(enum_range(null::size_code))::text as v`,
    );
    expect(r.rows.map((x) => x.v)).toEqual([...SIZE_CODES]);
  });
});
