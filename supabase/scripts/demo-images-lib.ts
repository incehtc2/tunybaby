/** Demo görselleri için ortak tanımlar: manifest okuma ve çıktı dosya adları (işleme, yükleme, test). */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const IMAGES_DIR = fileURLToPath(new URL('../../data/images/', import.meta.url));
export const DEMO_DIR = `${IMAGES_DIR}demo/`;
export const SRC_DIR = `${IMAGES_DIR}gelen/`;
/** Storage'daki yol öneki: panelden yüklenen görsellerle karışmaz, yeniden yüklemede güvenle değiştirilir. */
export const STORAGE_PREFIX = 'demo/';
export const BUCKET = 'product-images';

export interface ManifestProduct {
  src: string;
  product: string;
  color: string;
  alt: string;
  anchor?: 'left' | 'center' | 'right';
  box?: { x: number; w: number; vy: number };
}
export interface ManifestBanner {
  src: string;
  key: string;
  title: string;
  alt: string;
  link_type: 'product' | 'category' | 'collection' | 'url' | 'none';
  link_target: string;
  sort_order: number;
}
export interface ManifestCollection {
  src: string;
  collection: string;
  alt: string;
}
export interface Manifest {
  products: ManifestProduct[];
  banners: ManifestBanner[];
  collections: ManifestCollection[];
}

export function readManifest(): Manifest {
  return JSON.parse(readFileSync(`${IMAGES_DIR}manifest.json`, 'utf8')) as Manifest;
}

const TR: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };
export const slugify = (s: string): string =>
  s
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşü]/g, (c) => TR[c] ?? c)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Manifest → çıktı dosyaları (data/images/demo/ altındaki göreli yollar). Sıra = ürün görsel sırası. */
export function outputs(manifest: Manifest) {
  const counters = new Map<string, number>();
  const products = manifest.products.map((p) => {
    const base = `${p.product}-${slugify(p.color)}`;
    const n = (counters.get(base) ?? 0) + 1;
    counters.set(base, n);
    return { ...p, file: `products/${base}-${n}.webp` };
  });
  const banners = manifest.banners.map((b) => ({
    ...b,
    desktop: `banners/${b.key}-desktop.webp`,
    mobile: `banners/${b.key}-mobile.webp`,
  }));
  const collections = manifest.collections.map((c) => ({
    ...c,
    file: `collections/${c.collection}.webp`,
  }));
  return { products, banners, collections };
}
