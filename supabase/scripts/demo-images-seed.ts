/**
 * seed.sql içindeki demo görsel bölümünü manifest'ten yeniden üretir.
 *
 *   pnpm images:seed            → seed.sql'i günceller
 *   pnpm images:seed --check    → güncel değilse hata (test de denetler)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import {
  DEMO_DIR,
  SEED_BEGIN,
  SEED_END,
  outputs,
  readManifest,
  seedSql,
} from './demo-images-lib.ts';

const SEED = fileURLToPath(new URL('../seed.sql', import.meta.url));

export async function imageDims() {
  const manifest = readManifest();
  const dims = new Map<string, { width: number; height: number }>();
  for (const p of outputs(manifest).products) {
    const m = await sharp(`${DEMO_DIR}${p.file}`).metadata();
    dims.set(p.file, { width: m.width!, height: m.height! });
  }
  return { manifest, dims };
}

const { manifest, dims } = await imageDims();
const block = seedSql(manifest, dims);
const seed = readFileSync(SEED, 'utf8');
const i = seed.indexOf(SEED_BEGIN);
const j = seed.indexOf(SEED_END);
if (i < 0 || j < 0) throw new Error('seed.sql içinde demo-images işaretleri bulunamadı');
const next = seed.slice(0, i) + block + seed.slice(j + SEED_END.length);
if (process.argv.includes('--check')) {
  if (next !== seed) {
    // eslint-disable-next-line no-console
    console.error('seed.sql demo görsel bölümü güncel değil: pnpm images:seed');
    process.exit(1);
  }
} else {
  writeFileSync(SEED, next);
  // eslint-disable-next-line no-console
  console.log('seed.sql demo görsel bölümü güncellendi.');
}
