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
/** Uygulama ana sayfasının karşılama (hero) görseli: uygulamaya gömülür, veritabanından gelmez. */
export interface ManifestAppHero {
  src: string;
  /** Depo köküne göre çıktı yolu. */
  out: string;
  alt: string;
  /** 4:3 pencerenin yatay merkezi (0–1). */
  hx: number;
}
export interface Manifest {
  products: ManifestProduct[];
  banners: ManifestBanner[];
  collections: ManifestCollection[];
  appHero?: ManifestAppHero;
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

/**
 * Demo görsellerinin herkese açık adresi: GitHub deposundaki işlenmiş dosyalar (portfolyo/demo için;
 * karar 2026-12-21). Depo veya dal değişirse yalnızca burası güncellenir ve `pnpm images:seed` çalıştırılır.
 * `pnpm images:upload` bu kayıtları Supabase Storage adresleriyle değiştirebilir.
 */
export const PUBLIC_BASE =
  'https://raw.githubusercontent.com/incehtc2/tunybaby/main/data/images/demo/';

export const SEED_BEGIN = '-- >>> demo-images (üretildi: pnpm images:seed — elle düzenlemeyin)';
export const SEED_END = '-- <<< demo-images';

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;

/** seed.sql içindeki görsel bölümü: ürün görselleri, banner ve kapak adresleri, fotoğrafsız ürünlerin taslağa alınması. */
export function seedSql(
  manifest: Manifest,
  dims: Map<string, { width: number; height: number }>,
): string {
  const out = outputs(manifest);
  const order = new Map<string, number>();
  const rows = out.products.map((p) => {
    const n = order.get(p.product) ?? 0;
    order.set(p.product, n + 1);
    const d = dims.get(p.file);
    if (!d) throw new Error(`Boyut yok: ${p.file} (önce pnpm images:process)`);
    return `  (${q(p.product)}, ${q(p.color)}, ${q(p.file)}, ${q(p.alt)}, ${d.width}, ${d.height}, ${n})`;
  });
  const banners = out.banners.map(
    (b) => `  (${q(b.link_target)}, ${q(b.desktop)}, ${q(b.mobile)}, ${q(b.alt)})`,
  );
  const covers = out.collections.map((c) => `  (${q(c.collection)}, ${q(c.file)}, ${q(c.alt)})`);
  return [
    SEED_BEGIN,
    `-- Kaynak: data/images/manifest.json. Adres öneki: ${PUBLIC_BASE}`,
    'insert into public.product_images (product_id, color_id, url, alt_text, width, height, sort_order)',
    `select p.id, c.id, ${q(PUBLIC_BASE)} || x.file, x.alt, x.w, x.h, x.ord`,
    'from (values',
    rows.join(',\n'),
    ') as x(slug, color, file, alt, w, h, ord)',
    'join public.products p on p.slug = x.slug',
    'join public.product_colors c on c.product_id = p.id and c.name = x.color;',
    '',
    'update public.banners b set image_url = ' +
      q(PUBLIC_BASE) +
      ' || x.desktop, image_url_mobile = ' +
      q(PUBLIC_BASE) +
      ' || x.mobile, alt_text = x.alt',
    'from (values',
    banners.join(',\n'),
    ') as x(target, desktop, mobile, alt)',
    "where b.placement = 'home_hero' and b.link_target = x.target;",
    '',
    'update public.collections c set cover_url = ' +
      q(PUBLIC_BASE) +
      ' || x.file, cover_alt = x.alt',
    'from (values',
    covers.join(',\n'),
    ') as x(slug, file, alt)',
    'where c.slug = x.slug;',
    '',
    '-- Fotoğrafı olmayan ürünler taslakta (karar 2026-12-21): mağazada yalnızca fotoğraflı ürünler görünür.',
    '-- Panelden fotoğraf eklenip yayına alınabilir.',
    'update public.products p set is_active = false',
    'where not exists (select 1 from public.product_images i where i.product_id = p.id);',
    SEED_END,
  ].join('\n');
}
