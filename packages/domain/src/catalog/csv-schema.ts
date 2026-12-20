import { z } from 'zod';
import { parseTry } from '../pricing/money';
import { SIZE_CODES } from '../size/size-chart';
import { CARE_CODES, CLOSURE_TYPES, FIT_TYPES, GENDERS, SAFETY_TAGS, WASH_TEMPS } from './enums';

/**
 * Ürün CSV şablonu doğrulaması (docs/faz-0/03-urun-veri-sablonu.md).
 * Girdi: CSV satırı (tüm değerler string). Çıktı: veritabanına yazılmaya hazır tipli nesne.
 */

const bool = z.enum(['true', 'false']).transform((v) => v === 'true');
const optionalText = z
  .string()
  .trim()
  .transform((v) => (v === '' ? null : v));
const list = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .string()
    .trim()
    .transform((v) => (v === '' ? [] : v.split(';').map((s) => s.trim())))
    .pipe(z.array(z.enum(values)));
const money = z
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
const optionalMoney = z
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
const optionalCm = z
  .string()
  .trim()
  .transform((v) => (v === '' ? null : Number(v)))
  .pipe(z.number().positive().max(200).nullable());

export const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'validation.slug');

export const productCsvRowSchema = z
  .object({
    slug: slugSchema,
    name: z.string().trim().min(2).max(80),
    description: z.string().trim().min(1),
    category_slug: slugSchema,
    price: money,
    compare_at_price: optionalMoney,
    fabric_composition: z.string().trim().min(1),
    closure_type: z.enum(CLOSURE_TYPES),
    has_cords: bool,
    wash_temp_c: z.coerce
      .number()
      .refine((n) => (WASH_TEMPS as readonly number[]).includes(n), 'validation.washTemp'),
    care_codes: list(CARE_CODES),
    fit_type: z.enum([...FIT_TYPES, '']).transform((v) => (v === '' ? null : v)),
    usage_warning: optionalText,
    safety_tags: list(SAFETY_TAGS),
    gender: z.enum(GENDERS),
    origin_country: z
      .string()
      .trim()
      .regex(/^([A-Z]{2})?$/)
      .transform((v) => (v === '' ? null : v)),
    is_active: bool,
  })
  .refine((r) => r.compare_at_price === null || r.compare_at_price > r.price, {
    message: 'validation.compareAtPrice',
    path: ['compare_at_price'],
  });

export const variantCsvRowSchema = z.object({
  product_slug: slugSchema,
  sku: z.string().regex(/^TB-[A-Z0-9]+-[A-Z]+-[0-9A-Z-]+$/, 'validation.sku'),
  color_name: z.string().trim().min(1).max(40),
  color_hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'validation.hex'),
  pattern: optionalText,
  size_code: z.enum(SIZE_CODES),
  price_override: optionalMoney,
  stock_qty: z.coerce.number().int().min(0),
  chest_cm: optionalCm,
  length_cm: optionalCm,
  sleeve_cm: optionalCm,
});

export type ProductCsvRow = z.infer<typeof productCsvRowSchema>;
export type VariantCsvRow = z.infer<typeof variantCsvRowSchema>;
