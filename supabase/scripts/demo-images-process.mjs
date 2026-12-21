/**
 * Demo görsellerini işler: data/images/gelen/ (ham, git dışı) → data/images/demo/ (WebP, commit'lenir).
 * Eşleştirme ve kırpım tercihleri data/images/manifest.json'dadır. Tekrar çalıştırılabilir (deterministik).
 *
 *   pnpm --filter @tuny/supabase images:process
 */
import { mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { DEMO_DIR as OUT, SRC_DIR as SRC, outputs, readManifest } from './demo-images-lib.ts';

const manifest = readManifest();
const out = outputs(manifest);

const WEBP = { quality: 80, effort: 6, smartSubsample: true };

/**
 * Kaynakta verilen orana (w/h) sığan pencere. Yatay konum: anchor (left | center | right) veya hx (pencere
 * merkezi, 0–1). Dikey konum: vy (0 üst, 1 alt). box verilirse pencere genişliği kaynağa oranla (x, w) sabitlenir.
 */
function window(meta, ratio, { anchor = 'center', hx, vy = 0.5, box } = {}) {
  if (ratio === 'native') return { left: 0, top: 0, width: meta.width, height: meta.height };
  let w = box ? Math.round(meta.width * box.w) : meta.width;
  let h = Math.round(w / ratio);
  if (h > meta.height) {
    h = meta.height;
    w = Math.round(h * ratio);
  }
  const clampX = (x) => Math.max(0, Math.min(meta.width - w, Math.round(x)));
  const x = box
    ? clampX(meta.width * box.x)
    : hx !== undefined
      ? clampX(meta.width * hx - w / 2)
      : anchor === 'left'
        ? 0
        : anchor === 'right'
          ? meta.width - w
          : Math.round((meta.width - w) / 2);
  const y = Math.round((meta.height - h) * (box?.vy ?? vy));
  return { left: x, top: y, width: w, height: h };
}

async function render(src, out, ratio, maxW, opts = {}) {
  const img = sharp(`${SRC}${src}`).rotate();
  const meta = await img.metadata();
  const box = window(meta, ratio, opts);
  await img
    .extract(box)
    .resize({ width: Math.min(maxW, box.width), withoutEnlargement: true })
    .webp(WEBP)
    .toFile(`${OUT}${out}`);
}

rmSync(OUT, { recursive: true, force: true });
for (const d of ['products', 'banners', 'collections'])
  mkdirSync(`${OUT}${d}`, { recursive: true });

for (const p of out.products) {
  // Ürün: 3:4 (uygulamadaki kart oranı), en fazla 900 px genişlik.
  await render(p.src, p.file, 3 / 4, 900, { anchor: p.anchor, box: p.box });
}

/**
 * Banner kırpımları: masaüstü 16:7, mobil 4:5. Kare kaynaklarda (üstünde başlık ve köşede logo olan tanıtım
 * görselleri) mobil ve kapak kırpılmaz: 4:5 pencere yazıyı keser, logoyu yarım bırakır.
 */
const BANNER = {
  wide: { desktop: { vy: 0.4 }, mobile: { ratio: 4 / 5, hx: 0.57 } },
  square: { desktop: { vy: 0 }, mobile: { ratio: 'native' } },
  tall: { desktop: { vy: 0.45 }, mobile: { ratio: 4 / 5, vy: 0.03 } },
};
const shapeOf = (m) =>
  m.width / m.height > 1.2 ? 'wide' : m.width / m.height < 0.8 ? 'tall' : 'square';

for (const b of out.banners) {
  const shape = shapeOf(await sharp(`${SRC}${b.src}`).metadata());
  await render(b.src, b.desktop, 16 / 7, 1600, BANNER[shape].desktop);
  await render(b.src, b.mobile, BANNER[shape].mobile.ratio, 900, BANNER[shape].mobile);
}
for (const c of out.collections) {
  const shape = shapeOf(await sharp(`${SRC}${c.src}`).metadata());
  await render(c.src, c.file, BANNER[shape].mobile.ratio, 900, BANNER[shape].mobile);
}

// Uygulama karşılama görseli (4:3, uygulamaya gömülür)
if (manifest.appHero) {
  const h = manifest.appHero;
  const out = new URL(`../../${h.out}`, import.meta.url);
  const img = sharp(`${SRC}${h.src}`).rotate();
  const meta = await img.metadata();
  await img
    .extract(window(meta, 4 / 3, { hx: h.hx }))
    .resize({ width: 1200, withoutEnlargement: true })
    .webp(WEBP)
    .toFile(fileURLToPath(out));
}

// eslint-disable-next-line no-console
console.log(
  `İşlendi: ${manifest.products.length} ürün, ${manifest.banners.length} banner, ${manifest.collections.length} kapak → ${OUT}`,
);
