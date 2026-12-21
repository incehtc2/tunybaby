/**
 * İşlenmiş demo görsellerini (data/images/demo/) Supabase Storage'a yükler ve kayıtlara bağlar:
 * ürün görselleri (product_images), ana sayfa banner'ları, koleksiyon kapakları. Tekrar çalıştırılabilir:
 * yalnızca `demo/` önekli eski demo kayıtlarını değiştirir; panelden eklenen görsellere dokunmaz.
 *
 *   SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SECRET_KEY=sb_secret_... pnpm images:upload
 *   ... pnpm images:upload --check     → yalnızca doğrular, hiçbir şey yazmaz
 *
 * Gizli anahtar yalnızca bu komutun ortamında kullanılır; dosyaya yazılmaz, loglanmaz.
 * Önkoşul: migration'lar ve seed.sql uzak projeye uygulanmış olmalı (product-images deposu dahil).
 */
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';
import {
  BUCKET,
  DEMO_DIR,
  PUBLIC_BASE,
  STORAGE_PREFIX,
  outputs,
  readManifest,
} from './demo-images-lib.ts';

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
const checkOnly = process.argv.includes('--check');

function fail(message: string): never {
  // eslint-disable-next-line no-console
  console.error(`Hata: ${message}`);
  process.exit(1);
}
// eslint-disable-next-line no-console
const log = (m: string) => console.log(m);

if (!url || !key) fail('SUPABASE_URL ve SUPABASE_SECRET_KEY ortam değişkenleri gerekli.');
if (key.startsWith('sb_publishable_'))
  fail('Publishable anahtar yetmez; secret (sunucu) anahtarı gerekir.');

const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const out = outputs(readManifest());

// 1) Manifest ↔ veritabanı doğrulaması (hiçbir şey yazmadan önce)
const slugs = [...new Set(out.products.map((p) => p.product))];
const { data: products, error: pErr } = await db
  .from('products')
  .select('id, slug, name, product_colors(id, name)')
  .in('slug', slugs);
if (pErr) fail(`Ürünler okunamadı: ${pErr.message}`);
const bySlug = new Map((products ?? []).map((p) => [p.slug, p]));
const problems: string[] = [];
for (const p of out.products) {
  const prod = bySlug.get(p.product);
  if (!prod) problems.push(`ürün yok: ${p.product} (seed.sql uygulandı mı?)`);
  else if (!prod.product_colors.some((c) => c.name === p.color))
    problems.push(`renk yok: ${p.product} / ${p.color}`);
}
const { data: cols } = await db.from('collections').select('slug');
const colSlugs = new Set((cols ?? []).map((c) => c.slug));
for (const c of out.collections)
  if (!colSlugs.has(c.collection)) problems.push(`koleksiyon yok: ${c.collection}`);
const { data: bucket } = await db.storage.getBucket(BUCKET);
if (!bucket) problems.push(`depo yok: ${BUCKET} (20261222000100_admin.sql uygulandı mı?)`);
if (problems.length) fail(`Doğrulama başarısız:\n  - ${problems.join('\n  - ')}`);
log(
  `Doğrulandı: ${out.products.length} ürün görseli, ${out.banners.length} banner, ${out.collections.length} kapak.`,
);
if (checkOnly) process.exit(0);

// 2) Yükleme
async function upload(rel: string): Promise<string> {
  const path = `${STORAGE_PREFIX}${rel}`;
  const { error } = await db.storage.from(BUCKET).upload(path, readFileSync(`${DEMO_DIR}${rel}`), {
    contentType: 'image/webp',
    cacheControl: '31536000',
    upsert: true,
  });
  if (error) fail(`${rel} yüklenemedi: ${error.message}`);
  return db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

// 3) Ürün görselleri: önce bu ürünlerin eski demo görselleri silinir (Storage'daki demo/ önekli olanlar ve
// seed'in GitHub adresli kayıtları), sonra manifest sırasıyla eklenir. Panelden eklenenlere dokunulmaz.
const productIds = [...bySlug.values()].map((p) => p.id);
for (const pattern of [`%/${BUCKET}/${STORAGE_PREFIX}%`, `${PUBLIC_BASE}%`]) {
  const { error: delErr } = await db
    .from('product_images')
    .delete()
    .in('product_id', productIds)
    .like('url', pattern);
  if (delErr) fail(`Eski demo görselleri silinemedi: ${delErr.message}`);
}

const order = new Map<string, number>();
for (const p of out.products) {
  const prod = bySlug.get(p.product)!;
  const meta = await sharp(`${DEMO_DIR}${p.file}`).metadata();
  const sort = order.get(p.product) ?? 0;
  order.set(p.product, sort + 1);
  const { error } = await db.from('product_images').insert({
    product_id: prod.id,
    color_id: prod.product_colors.find((c) => c.name === p.color)!.id,
    url: await upload(p.file),
    alt_text: p.alt,
    width: meta.width,
    height: meta.height,
    sort_order: sort,
  });
  if (error) fail(`${p.file} kaydedilemedi: ${error.message}`);
}
log(`Ürün görselleri: ${out.products.length}`);

// 4) Banner'lar: bağlantı hedefiyle eşleşir (seed ile aynı); yoksa eklenir.
for (const b of out.banners) {
  const row = {
    placement: 'home_hero',
    image_url: await upload(b.desktop),
    image_url_mobile: await upload(b.mobile),
    alt_text: b.alt,
    title: b.title,
    link_type: b.link_type,
    link_target: b.link_target,
    sort_order: b.sort_order,
    is_active: true,
  };
  const { data: existing } = await db
    .from('banners')
    .select('id')
    .eq('placement', 'home_hero')
    .eq('link_target', b.link_target)
    .limit(1);
  const { error } = existing?.[0]
    ? await db.from('banners').update(row).eq('id', existing[0].id)
    : await db.from('banners').insert(row);
  if (error) fail(`Banner ${b.key} kaydedilemedi: ${error.message}`);
}
log(`Banner'lar: ${out.banners.length}`);

// 5) Koleksiyon kapakları
for (const c of out.collections) {
  const { error } = await db
    .from('collections')
    .update({ cover_url: await upload(c.file), cover_alt: c.alt })
    .eq('slug', c.collection);
  if (error) fail(`Kapak ${c.collection} kaydedilemedi: ${error.message}`);
}
log(`Koleksiyon kapakları: ${out.collections.length}`);
log('Tamam. Uygulama ve panel yeni görselleri yeniden yayın gerekmeden gösterir.');
