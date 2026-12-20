import { z } from 'zod';
import { parseTry } from '../pricing/money';
import { SIZE_CODES, type SizeCode } from '../size/size-chart';
import { slugSchema } from '../catalog/csv-schema';

/**
 * Yönetim paneli iş kuralları (spec §11, §9). Veritabanı fonksiyonları aynı kuralları
 * sunucuda yeniden uygular; buradakiler formda erken ve anlaşılır hata vermek içindir.
 */

// ---------------------------------------------------------------------
// Roller ve erişim
// ---------------------------------------------------------------------
export const STAFF_ROLES = ['admin', 'editor', 'warehouse', 'support'] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const ADMIN_SECTIONS = [
  'dashboard',
  'orders',
  'returns',
  'products',
  'stock',
  'collections',
  'banners',
  'coupons',
  'reviews',
  'customers',
  'settings',
  'staff',
  'audit',
] as const;
export type AdminSection = (typeof ADMIN_SECTIONS)[number];

/**
 * Bölüm → erişebilen roller. RLS politikaları ve admin_* fonksiyonlarındaki kontrollerle aynıdır;
 * panel yalnızca kullanıcının yetkisi olan menüleri gösterir.
 */
export const SECTION_ROLES: Record<AdminSection, readonly StaffRole[]> = {
  dashboard: STAFF_ROLES,
  orders: ['admin', 'warehouse', 'support'],
  returns: ['admin', 'warehouse', 'support'],
  products: ['admin', 'editor'],
  stock: ['admin', 'editor', 'warehouse'],
  collections: ['admin', 'editor'],
  banners: ['admin', 'editor'],
  coupons: ['admin', 'editor'],
  reviews: ['admin', 'editor', 'support'],
  customers: ['admin', 'support'],
  settings: ['admin'],
  staff: ['admin'],
  audit: ['admin'],
};

export function canAccess(section: AdminSection, roles: readonly string[]): boolean {
  return SECTION_ROLES[section].some((r) => roles.includes(r));
}

export function accessibleSections(roles: readonly string[]): AdminSection[] {
  return ADMIN_SECTIONS.filter((s) => canAccess(s, roles));
}

/** Sipariş/iade üzerindeki işlemler (admin_* fonksiyonlarıyla aynı rol kuralı). */
export const ACTION_ROLES = {
  shipOrder: ['admin', 'warehouse'],
  markDelivered: ['admin', 'warehouse'],
  cancelOrder: ['admin', 'support'],
  approveReturn: ['admin', 'support'],
  receiveReturn: ['admin', 'warehouse', 'support'],
  refundReturn: ['admin', 'support'],
} as const satisfies Record<string, readonly StaffRole[]>;
export type AdminAction = keyof typeof ACTION_ROLES;

export function canDo(action: AdminAction, roles: readonly string[]): boolean {
  return (ACTION_ROLES[action] as readonly string[]).some((r) => roles.includes(r));
}

// ---------------------------------------------------------------------
// Sipariş ve iade durum geçişleri
// ---------------------------------------------------------------------
export type OrderStatusValue =
  | 'awaiting_payment'
  | 'preparing'
  | 'shipped'
  | 'delivered'
  | 'return_in_progress'
  | 'returned'
  | 'cancelled';

export interface OrderActionState {
  status: OrderStatusValue;
  payment_status: string;
}

/** Bir siparişte o an mümkün olan işlemler (rol kontrolü ayrıca yapılır). */
export function availableOrderActions(o: OrderActionState): AdminAction[] {
  const out: AdminAction[] = [];
  if (o.status === 'preparing' && o.payment_status === 'paid') out.push('shipOrder');
  if (o.status === 'shipped') out.push('markDelivered');
  if (o.status === 'awaiting_payment' || o.status === 'preparing') out.push('cancelOrder');
  return out;
}

export type ReturnStatusValue =
  'requested' | 'approved' | 'rejected' | 'in_transit' | 'received' | 'refunded';
export type ReturnAction = 'approve' | 'reject' | 'mark_received' | 'refund';

export function availableReturnActions(status: ReturnStatusValue): ReturnAction[] {
  switch (status) {
    case 'requested':
      return ['approve', 'reject'];
    case 'approved':
    case 'in_transit':
      return ['mark_received'];
    case 'received':
      return ['refund'];
    default:
      return [];
  }
}

// ---------------------------------------------------------------------
// Formlar
// ---------------------------------------------------------------------
export const trackingNoSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9-]{6,40}$/, 'validation.trackingNo');

export const shipOrderSchema = z.object({
  carrier: z.string().trim().min(2, 'validation.required').max(60),
  tracking_no: trackingNoSchema,
});

const moneyField = z
  .string()
  .trim()
  .transform((v, ctx) => {
    try {
      return parseTry(v);
    } catch {
      ctx.addIssue({ code: 'custom', message: 'validation.price' });
      return z.NEVER;
    }
  });
const optionalMoneyField = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (v === '') return null;
    try {
      return parseTry(v);
    } catch {
      ctx.addIssue({ code: 'custom', message: 'validation.price' });
      return z.NEVER;
    }
  });
const optionalDate = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (v === '') return null;
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: 'custom', message: 'validation.date' });
      return z.NEVER;
    }
    return d.toISOString();
  });
const checkbox = z
  .union([z.literal('on'), z.literal('true'), z.literal(''), z.undefined(), z.null()])
  .transform((v) => v === 'on' || v === 'true');

/** Kupon formu (spec §11: kullanım limiti, kişi başı limit, minimum tutar). */
export const couponFormSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{3,24}$/, 'validation.couponCode'),
    type: z.enum(['percent', 'fixed', 'free_shipping']),
    value: z.string().trim(),
    min_order: optionalMoneyField,
    starts_at: optionalDate,
    ends_at: optionalDate,
    usage_limit: z
      .string()
      .trim()
      .transform((v) => (v === '' ? null : Number(v)))
      .pipe(z.number().int().positive().nullable()),
    per_user_limit: z
      .string()
      .trim()
      .transform((v) => (v === '' ? null : Number(v)))
      .pipe(z.number().int().positive().nullable()),
    is_active: checkbox,
  })
  .transform((c, ctx) => {
    let value = 0;
    if (c.type === 'percent') {
      value = Number(c.value);
      if (!Number.isInteger(value) || value < 1 || value > 100) {
        ctx.addIssue({ code: 'custom', path: ['value'], message: 'validation.percent' });
      }
    } else if (c.type === 'fixed') {
      try {
        value = parseTry(c.value);
        if (value <= 0) throw new Error();
      } catch {
        ctx.addIssue({ code: 'custom', path: ['value'], message: 'validation.price' });
      }
    }
    if (c.starts_at && c.ends_at && c.ends_at <= c.starts_at) {
      ctx.addIssue({ code: 'custom', path: ['ends_at'], message: 'validation.dateOrder' });
    }
    return {
      code: c.code,
      type: c.type,
      value,
      min_order_kurus: c.min_order ?? 0,
      starts_at: c.starts_at,
      ends_at: c.ends_at,
      usage_limit: c.usage_limit,
      per_user_limit: c.per_user_limit,
      is_active: c.is_active,
    };
  });
export type CouponForm = z.output<typeof couponFormSchema>;

export const BANNER_LINK_TYPES = ['product', 'category', 'collection', 'url', 'none'] as const;

/** Banner formu (spec §11: yerleşim, zamanlama, mobil ve masaüstü görseli). */
export const bannerFormSchema = z
  .object({
    placement: z
      .string()
      .trim()
      .regex(/^[a-z_]{3,40}$/, 'validation.placement'),
    title: z
      .string()
      .trim()
      .max(80)
      .transform((v) => (v === '' ? null : v)),
    image_url: z.url('validation.url'),
    image_url_mobile: z
      .string()
      .trim()
      .transform((v) => (v === '' ? null : v))
      .pipe(z.url('validation.url').nullable()),
    alt_text: z.string().trim().min(3, 'validation.altText').max(200),
    link_type: z.enum(BANNER_LINK_TYPES),
    link_target: z
      .string()
      .trim()
      .transform((v) => (v === '' ? null : v)),
    starts_at: optionalDate,
    ends_at: optionalDate,
    sort_order: z.coerce.number().int().min(0).max(999),
    is_active: checkbox,
  })
  .superRefine((b, ctx) => {
    if (b.link_type !== 'none' && !b.link_target) {
      ctx.addIssue({ code: 'custom', path: ['link_target'], message: 'validation.required' });
    }
    if (b.link_type === 'url' && b.link_target && !/^https:\/\//.test(b.link_target)) {
      ctx.addIssue({ code: 'custom', path: ['link_target'], message: 'validation.httpsUrl' });
    }
    if (
      (b.link_type === 'product' || b.link_type === 'category' || b.link_type === 'collection') &&
      b.link_target &&
      !slugSchema.safeParse(b.link_target).success
    ) {
      ctx.addIssue({ code: 'custom', path: ['link_target'], message: 'validation.slug' });
    }
    if (b.starts_at && b.ends_at && b.ends_at <= b.starts_at) {
      ctx.addIssue({ code: 'custom', path: ['ends_at'], message: 'validation.dateOrder' });
    }
  })
  .transform((b) => ({ ...b, link_target: b.link_type === 'none' ? null : b.link_target }));
export type BannerForm = z.output<typeof bannerFormSchema>;

/** Mağaza ayarları (spec §11 "Ayarlar"). */
export const storeSettingsSchema = z.object({
  shipping_fee: moneyField,
  free_shipping_threshold: moneyField,
  return_window_days: z.coerce.number().int().min(14, 'validation.returnWindow').max(60),
  low_stock_threshold: z.coerce.number().int().min(0).max(100),
});

// ---------------------------------------------------------------------
// Varyant matrisi (spec §11: renk × beden) ve SKU
// ---------------------------------------------------------------------
const TR_MAP: Record<string, string> = { Ç: 'C', Ğ: 'G', İ: 'I', I: 'I', Ö: 'O', Ş: 'S', Ü: 'U' };

/** "Buz mavisi" → "BUZ"; Türkçe harfler sadeleşir, yalnızca A–Z kalır. */
export function skuToken(text: string, len = 3): string {
  const up = text.toLocaleUpperCase('tr-TR');
  const ascii = [...up].map((ch) => TR_MAP[ch] ?? ch).join('');
  const letters = ascii.replace(/[^A-Z]/g, '');
  return (letters || 'X').slice(0, len).padEnd(len, 'X');
}

/** Boyut kodu SKU biçiminde: "0-3m" → "0-3M". */
export function sizeToken(size: SizeCode): string {
  return size.toUpperCase();
}

/** Ürün kodu: "TB-BODY01-..." içindeki orta kısım. Slug'dan türetilir. */
export function productCode(slug: string, seq = 1): string {
  const base = slug
    .split('-')
    .map((p) => p.replace(/[^a-z0-9]/g, ''))
    .join('')
    .toUpperCase()
    .slice(0, 6);
  return `${base || 'URUN'}${String(seq).padStart(2, '0')}`;
}

export function buildSku(code: string, colorName: string, size: SizeCode): string {
  return `TB-${code}-${skuToken(colorName)}-${sizeToken(size)}`;
}

export const SKU_PATTERN = /^TB-[A-Z0-9]+-[A-Z]+-[0-9A-Z-]+$/;

export interface MatrixColor {
  id: string;
  name: string;
}
export interface MatrixVariant {
  color_id: string;
  size: SizeCode;
  sku: string;
}

/**
 * Seçilen renk × beden kombinasyonları için eksik varyantları üretir. Var olanlara dokunmaz.
 * Aynı ürün içinde aynı SKU'yu üreten renkler (ör. "Mavi" ve "Mavi çizgili") sonek alır.
 */
export function missingVariants(
  code: string,
  colors: readonly MatrixColor[],
  sizes: readonly SizeCode[],
  existing: readonly MatrixVariant[],
): MatrixVariant[] {
  const have = new Set(existing.map((v) => `${v.color_id}|${v.size}`));
  const usedSkus = new Set(existing.map((v) => v.sku));
  const out: MatrixVariant[] = [];
  const orderedSizes = SIZE_CODES.filter((s) => sizes.includes(s));
  for (const c of colors) {
    for (const size of orderedSizes) {
      if (have.has(`${c.id}|${size}`)) continue;
      let sku = buildSku(code, c.name, size);
      let n = 2;
      while (usedSkus.has(sku)) {
        sku = `TB-${code}-${skuToken(c.name)}${String.fromCharCode(64 + n)}-${sizeToken(size)}`;
        n++;
      }
      usedSkus.add(sku);
      out.push({ color_id: c.id, size, sku });
    }
  }
  return out;
}

// ---------------------------------------------------------------------
// Toplu stok CSV'si: "sku,stock_qty" başlıklı
// ---------------------------------------------------------------------
export interface StockCsvResult {
  items: { sku: string; stock_qty: number }[];
  errors: { line: number; message: string }[];
}

export function parseStockCsv(text: string): StockCsvResult {
  // trimStart, Excel'in eklediği BOM (U+FEFF) karakterini de temizler.
  const lines = text
    .trimStart()
    .split(/\r?\n/)
    .map((l) => l.trim());
  const items: StockCsvResult['items'] = [];
  const errors: StockCsvResult['errors'] = [];
  const header = (lines[0] ?? '')
    .toLowerCase()
    .split(/[;,]/)
    .map((h) => h.trim());
  const skuIdx = header.indexOf('sku');
  const qtyIdx = header.indexOf('stock_qty');
  if (skuIdx < 0 || qtyIdx < 0) {
    return { items, errors: [{ line: 1, message: 'csv.stockHeader' }] };
  }
  const seen = new Map<string, number>();
  lines.slice(1).forEach((line, i) => {
    const lineNo = i + 2;
    if (line === '') return;
    const cells = line.split(/[;,]/).map((c) => c.trim());
    const sku = (cells[skuIdx] ?? '').toUpperCase();
    const raw = cells[qtyIdx] ?? '';
    if (!SKU_PATTERN.test(sku)) {
      errors.push({ line: lineNo, message: 'validation.sku' });
      return;
    }
    if (!/^\d{1,6}$/.test(raw)) {
      errors.push({ line: lineNo, message: 'validation.stockQty' });
      return;
    }
    if (seen.has(sku)) {
      errors.push({ line: lineNo, message: 'csv.duplicateSku' });
      return;
    }
    seen.set(sku, lineNo);
    items.push({ sku, stock_qty: Number(raw) });
  });
  return { items, errors };
}

/** CSV hücresi kaçışı (virgül, tırnak, satır sonu) ve formül enjeksiyonuna karşı koruma. */
export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let s = Array.isArray(value) ? value.join(';') : String(value);
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(header: readonly string[], rows: readonly Record<string, unknown>[]): string {
  return [header.join(','), ...rows.map((r) => header.map((h) => csvCell(r[h])).join(','))].join(
    '\n',
  );
}

// ---------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------
export const DASHBOARD_RANGES = [7, 30, 90] as const;
export type DashboardRange = (typeof DASHBOARD_RANGES)[number];

export function parseDashboardRange(v: string | undefined): DashboardRange {
  const n = Number(v);
  return (DASHBOARD_RANGES as readonly number[]).includes(n) ? (n as DashboardRange) : 30;
}

/** Veritabanı hata mesajından i18n anahtarı çıkarır (admin_* fonksiyonları anahtar fırlatır). */
export function dbErrorKey(message: string | undefined | null): string {
  const m = (message ?? '').trim();
  if (/permission denied|forbidden|row-level security/i.test(m)) return 'errors.forbidden';
  if (/^[a-z_]+$/.test(m)) return `errors.${m}`;
  return 'errors.generic';
}

/**
 * RFC 4180 CSV ayrıştırıcı: tırnaklı alan, kaçışlı tırnak ("") ve alan içi satır sonu.
 * Ayraç ilk satırdan seçilir (virgül veya Excel TR'nin noktalı virgülü). Başlık satırı anahtar olur.
 */
export function parseCsv(text: string): { header: string[]; rows: Record<string, string>[] } {
  const src = text.trimStart();
  const firstLine = src.slice(0, src.search(/\r?\n|$/));
  const delim =
    (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';
  const records: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]!;
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === delim) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      records.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell);
    records.push(row);
  }
  const nonEmpty = records.filter((r) => r.some((c) => c.trim() !== ''));
  const header = (nonEmpty[0] ?? []).map((h) => h.trim().toLowerCase());
  const rows = nonEmpty
    .slice(1)
    .map((r) => Object.fromEntries(header.map((h, j) => [h, r[j] ?? ''])));
  return { header, rows };
}
