// @ts-check
/**
 * Logodan (assets/brand/logo.webp) uygulama ikonlarını ve açılış görselini üretir.
 *
 * Logo kâğıt dokulu krem zemin üzerinde altın çizgilerden oluşur. Doku küçük boyutlarda kirli
 * görüneceği için çizgiler parlaklık eşiğiyle maskelenir; renk marka token'ından (accent) verilir,
 * zemin token'daki krem (background). Böylece ikon ve açılış ekranı token'larla birebir uyumlu olur.
 *
 *   node scripts/gen-brand-assets.mjs
 *
 * Bağımlılık: sharp (monorepoda yönetim paneli üzerinden mevcut). Yalnızca geliştirici aracıdır;
 * uygulama paketine girmez.
 */
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const require = createRequire(join(root, 'package.json'));
/** @type {typeof import('sharp')} */
const sharp = require('sharp');

const assets = join(root, 'assets');
const LOGO = join(assets, 'brand', 'logo.webp');

// Token renkleri (packages/tokens/src/colors.ts ile aynı; app-config.test.ts zemini doğrular)
const CREAM = '#F7F2EA'; // lightColors.background
const GOLD = '#A27D45'; // lightColors.accent

// Logo 1024×1024: amblem (hilal + ayıcık + yıldızlar) yaklaşık bu kutuda; yazı altında.
const EMBLEM = { left: 300, top: 225, width: 424, height: 380 };
// Açılış ekranı: amblem + "TUNY BABY" + "PREMIUM BABYWEAR"
const FULL = { left: 170, top: 225, width: 684, height: 570 };
// Yalnızca "TUNY BABY" yazısı (yatay logonun sağ tarafı)
const WORDMARK = { left: 180, top: 620, width: 664, height: 110 };

/** Bölgedeki koyu (altın) çizgileri alfa maskesine çevirir: çizgi = opak, kâğıt = saydam. */
async function lineMask(region) {
  return sharp(LOGO)
    .extract(region)
    .greyscale()
    .normalise()
    .negate()
    .linear(2.2, -150) // kâğıt dokusunu bastır, çizgiyi güçlendir
    .toBuffer();
}

/** Maskeyi verilen renkte, saydam zeminli PNG'ye çevirir. */
async function colored(region, color) {
  const mask = await lineMask(region);
  const { width = 0, height = 0 } = await sharp(mask).metadata();
  return sharp({ create: { width, height, channels: 3, background: color } })
    .joinChannel(mask)
    .png()
    .toBuffer();
}

/** İçeriği kare tuvale ortalar (oran: içerik genişliğinin tuvale oranı). */
async function onCanvas(input, size, ratio, background) {
  const content = await sharp(input)
    .resize({ width: Math.round(size * ratio), height: Math.round(size * ratio), fit: 'inside' })
    .toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: content, gravity: 'center' }])
    .png();
}

const transparent = { r: 0, g: 0, b: 0, alpha: 0 };
const emblemGold = await colored(EMBLEM, GOLD);
const emblemWhite = await colored(EMBLEM, '#FFFFFF');
const fullGold = await colored(FULL, GOLD);

// iOS / genel ikon: krem zemin, amblem %72
await (await onCanvas(emblemGold, 1024, 0.72, CREAM)).toFile(join(assets, 'icon.png'));
// Android uyarlanabilir ikon: ön plan güvenli alanda (%66 içinde), zemin düz krem, tek renkli sürüm beyaz
await (
  await onCanvas(emblemGold, 1024, 0.55, transparent)
).toFile(join(assets, 'android-icon-foreground.png'));
await sharp({ create: { width: 1024, height: 1024, channels: 3, background: CREAM } })
  .png()
  .toFile(join(assets, 'android-icon-background.png'));
await (
  await onCanvas(emblemWhite, 1024, 0.55, transparent)
).toFile(join(assets, 'android-icon-monochrome.png'));
// Açılış ekranı görseli (zemin app.config'te token rengi)
await (await onCanvas(fullGold, 1024, 0.9, transparent)).toFile(join(assets, 'splash-icon.png'));
// Web favicon
await (await onCanvas(emblemGold, 48, 0.9, CREAM)).toFile(join(assets, 'favicon.png'));

// Yatay logo (başlık çubukları): solda amblem, sağda "TUNY BABY". Beyaz + saydam: rengi uygulama
// (tintColor) ve panel (CSS mask) temadan verir; koyu temada da token rengiyle görünür.
const LOGO_H = 160;
const emblemSmall = await sharp(emblemWhite).resize({ height: LOGO_H }).toBuffer();
const wordSmall = await sharp(await colored(WORDMARK, '#FFFFFF'))
  .resize({ height: Math.round(LOGO_H * 0.42) })
  .toBuffer();
const eW = (await sharp(emblemSmall).metadata()).width ?? 0;
const wMeta = await sharp(wordSmall).metadata();
const gap = Math.round(LOGO_H * 0.12);
const horizontal = await sharp({
  create: {
    width: eW + gap + (wMeta.width ?? 0),
    height: LOGO_H,
    channels: 4,
    background: transparent,
  },
})
  .composite([
    { input: emblemSmall, left: 0, top: 0 },
    {
      input: wordSmall,
      left: eW + gap,
      top: Math.round((LOGO_H - (wMeta.height ?? 0)) / 2 + LOGO_H * 0.06),
    },
  ])
  .raw()
  .toBuffer({ resolveWithObject: true });
// İnce altın çizgiler küçük boyutta soluklaşır: yarı saydam kenarların opaklığı artırılır (×1.9), böylece
// logo başlık çubuğunda net ve dolgun görünür. Tam saydam alan saydam kalır.
const ALPHA_GAIN = 1.9;
const px = horizontal.data;
for (let i = 3; i < px.length; i += 4) px[i] = Math.min(255, Math.round(px[i] * ALPHA_GAIN));
const horizontalPng = await sharp(px, { raw: horizontal.info }).png().toBuffer();
await sharp(horizontalPng).toFile(join(assets, 'brand', 'logo-horizontal.png'));
// Yönetim paneli aynı yatay logoyu kullanır.
await sharp(horizontalPng).toFile(
  join(root, '..', 'admin', 'public', 'brand', 'logo-horizontal.png'),
);

process.stdout.write(
  'Marka görselleri üretildi: icon, android-icon-*, splash-icon, favicon, logo-horizontal (mobil + panel)\n',
);
