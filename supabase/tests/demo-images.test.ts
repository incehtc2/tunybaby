import { existsSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import {
  DEMO_DIR,
  outputs,
  PUBLIC_BASE,
  readManifest,
  SEED_BEGIN,
  SEED_END,
  seedSql,
} from '../scripts/demo-images-lib';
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

  it('yayındaki her üründe fotoğraf var; fotoğrafsız ürünler taslakta', async () => {
    const r = (
      await db.query<{ slug: string; is_active: boolean; images: number }>(
        `select p.slug, p.is_active, (select count(*)::int from product_images i where i.product_id = p.id) as images
         from products p`,
      )
    ).rows;
    expect(r.filter((p) => p.is_active && p.images === 0)).toEqual([]);
    expect(r.filter((p) => !p.is_active && p.images > 0)).toEqual([]);
    expect(r.filter((p) => p.is_active).length).toBe(
      new Set(out.products.map((p) => p.product)).size,
    );
  });

  it('banner ve kapaklarda çizim kalmadı; hepsi yayınlanmış görsel adresi', async () => {
    const banners = (
      await db.query<{ image_url: string; image_url_mobile: string | null }>(
        'select image_url, image_url_mobile from banners where is_active',
      )
    ).rows;
    expect(banners.length).toBe(out.banners.length);
    for (const b of banners) {
      expect(b.image_url.startsWith(PUBLIC_BASE)).toBe(true);
      expect(b.image_url_mobile?.startsWith(PUBLIC_BASE)).toBe(true);
    }
    const covers = (
      await db.query<{ cover_url: string | null }>('select cover_url from collections')
    ).rows;
    expect(covers.every((c) => c.cover_url?.startsWith(PUBLIC_BASE))).toBe(true);
  });

  it('seed.sql görsel bölümü manifest ile güncel (pnpm images:seed)', async () => {
    const dims = new Map<string, { width: number; height: number }>();
    for (const p of out.products) {
      const m = await sharp(`${DEMO_DIR}${p.file}`).metadata();
      dims.set(p.file, { width: m.width!, height: m.height! });
    }
    const seed = readFileSync(new URL('../seed.sql', import.meta.url), 'utf8');
    const block = seed.slice(seed.indexOf(SEED_BEGIN), seed.indexOf(SEED_END) + SEED_END.length);
    expect(block).toBe(seedSql(manifest, dims));
  });
});
