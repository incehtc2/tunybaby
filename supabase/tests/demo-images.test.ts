import { existsSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { DEMO_DIR, outputs, readManifest } from '../scripts/demo-images-lib';
import { createSeededDb } from './harness';

/**
 * Demo görselleri (data/images/manifest.json) demo veriyle tutarlı mı? Yükleme komutu
 * (`pnpm images:upload`) uzak projede aynı eşleştirmeyi yapar; burada çevrimdışı doğrulanır.
 */

const manifest = readManifest();
const out = outputs(manifest);
let db: PGlite;

beforeAll(async () => {
  db = await createSeededDb();
});

describe('demo görselleri', () => {
  it('her ürün görseli var olan bir ürün ve renge bağlı', async () => {
    const rows = (
      await db.query<{ slug: string; color: string }>(
        `select p.slug, c.name as color from products p join product_colors c on c.product_id = p.id`,
      )
    ).rows;
    const have = new Set(rows.map((r) => `${r.slug}|${r.color}`));
    const missing = out.products
      .filter((p) => !have.has(`${p.product}|${p.color}`))
      .map((p) => p.src);
    expect(missing).toEqual([]);
  });

  it('banner bağlantıları ve kapaklar var olan koleksiyonlara gider; seed banner sırası aynı', async () => {
    const cols = new Set(
      (await db.query<{ slug: string }>('select slug from collections')).rows.map((r) => r.slug),
    );
    expect(
      out.banners.filter((b) => b.link_type === 'collection' && !cols.has(b.link_target)),
    ).toEqual([]);
    expect(out.collections.filter((c) => !cols.has(c.collection))).toEqual([]);
    const seeded = (
      await db.query<{ link_target: string }>(
        `select link_target from banners where placement = 'home_hero' order by sort_order`,
      )
    ).rows.map((r) => r.link_target);
    expect(seeded).toEqual(out.banners.map((b) => b.link_target));
  });

  it('işlenmiş dosyaların hepsi üretilmiş (pnpm images:process)', () => {
    const files = [
      ...out.products.map((p) => p.file),
      ...out.banners.flatMap((b) => [b.desktop, b.mobile]),
      ...out.collections.map((c) => c.file),
    ];
    expect(files.filter((f) => !existsSync(`${DEMO_DIR}${f}`))).toEqual([]);
  });

  it('her görselin anlamlı alternatif metni var (spec §7)', () => {
    const all = [...out.products, ...out.banners, ...out.collections];
    expect(all.filter((x) => x.alt.trim().length < 10).map((x) => x.src)).toEqual([]);
  });

  it('görseli olmayan ürün kalmadı mı? (bilgi amaçlı, kırılmaz)', async () => {
    const withImages = new Set(out.products.map((p) => p.product));
    const all = (await db.query<{ slug: string }>('select slug from products')).rows.map(
      (r) => r.slug,
    );
    // Görseli olmayan ürünler uygulamada çizimle (ProductArt) gösterilir.
    expect(all.filter((s) => withImages.has(s)).length).toBe(withImages.size);
  });
});
