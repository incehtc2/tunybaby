import {
  CARE_CODES,
  CLOSURE_TYPES,
  FIT_TYPES,
  GENDERS,
  parseTry,
  SAFETY_TAGS,
  slugSchema,
  WASH_TEMPS,
} from '@tuny/domain';
import { z } from 'zod';

const text = (max: number) => z.string().trim().max(max);
const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === '' ? null : v));
const money = z.string().transform((v, ctx) => {
  try {
    return parseTry(v);
  } catch {
    ctx.addIssue({ code: 'custom', message: 'validation.price' });
    return z.NEVER;
  }
});
const optionalMoney = z.string().transform((v, ctx) => {
  if (v.trim() === '') return null;
  try {
    return parseTry(v);
  } catch {
    ctx.addIssue({ code: 'custom', message: 'validation.price' });
    return z.NEVER;
  }
});
const list = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]))
    .pipe(z.array(z.enum(values)));

/** Ürün formu → products satırı (CSV şemasıyla aynı kurallar: docs/faz-0/03-urun-veri-sablonu.md). */
export const productFormSchema = z
  .object({
    name: text(80).min(2, 'validation.required'),
    slug: slugSchema,
    category_id: z.uuid('validation.required'),
    price: money,
    compare_at: optionalMoney,
    description: text(500).min(1, 'validation.required'),
    long_description: optional(5000),
    fabric_composition: text(120).min(1, 'validation.required'),
    closure_type: z.enum(CLOSURE_TYPES),
    has_cords: z
      .string()
      .optional()
      .transform((v) => v === 'on'),
    wash_temp_c: z.coerce
      .number()
      .refine((n) => (WASH_TEMPS as readonly number[]).includes(n), 'validation.washTemp'),
    care_codes: list(CARE_CODES),
    safety_tags: list(SAFETY_TAGS),
    fit_type: z.enum([...FIT_TYPES, '']).transform((v) => (v === '' ? null : v)),
    gender: z.enum(GENDERS),
    usage_warning: optional(300),
    origin_country: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^([A-Z]{2})?$/, 'validation.invalid')
      .transform((v) => (v === '' ? null : v)),
    model_info: optional(120),
    is_active: z
      .string()
      .optional()
      .transform((v) => v === 'on'),
  })
  .refine((p) => p.compare_at === null || p.compare_at > p.price, {
    message: 'validation.compareAtPrice',
    path: ['compare_at'],
  })
  .transform(({ price, compare_at, ...rest }) => ({
    ...rest,
    price_kurus: price,
    compare_at_kurus: compare_at,
  }));

export const colorFormSchema = z.object({
  name: text(40).min(1, 'validation.required'),
  hex: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'validation.hex')
    .transform((v) => v.toUpperCase()),
  pattern: optional(40),
});
