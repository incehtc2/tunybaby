'use server';

import { parseCsv, productCsvRowSchema, variantCsvRowSchema } from '@tuny/domain';
import { revalidatePath } from 'next/cache';
import type { z } from 'zod';
import { t, tDynamic } from '@/i18n';
import { failure } from '@/lib/actions';
import { requireSection } from '@/lib/auth';

export interface ImportState {
  ok: boolean;
  message?: string;
  errors?: string[];
  ready?: { products: number; variants: number };
}

const MAX_BYTES = 2 * 1024 * 1024;

async function readFile(fd: FormData, name: string): Promise<string | null> {
  const f = fd.get(name);
  if (!(f instanceof File) || f.size === 0) return null;
  if (f.size > MAX_BYTES) throw new Error('too_large');
  return f.text();
}

function validate<S extends z.ZodType>(
  text: string | null,
  schema: S,
  file: string,
  errors: string[],
): z.output<S>[] {
  if (!text) return [];
  const out: z.output<S>[] = [];
  parseCsv(text).rows.forEach((row, i) => {
    const r = schema.safeParse(row);
    if (r.success) out.push(r.data);
    else
      for (const issue of r.error.issues.slice(0, 3)) {
        errors.push(
          t('import.line', {
            file,
            line: i + 2,
            field: issue.path.join('.') || '—',
            message: tDynamic(issue.message, undefined, 'validation.invalid'),
          }),
        );
      }
  });
  return out;
}

/** "Kontrol et" yalnızca doğrular; "İçe aktar" hatasızsa tek işlemde yazar (admin_import_catalog). */
export async function importCatalog(_: ImportState, fd: FormData): Promise<ImportState> {
  const { supabase } = await requireSection('products');
  let productsText: string | null;
  let variantsText: string | null;
  try {
    productsText = await readFile(fd, 'products');
    variantsText = await readFile(fd, 'variants');
  } catch {
    return { ok: false, message: t('errors.too_many_items') };
  }
  if (!productsText && !variantsText) return { ok: false, message: t('csv.empty') };

  const errors: string[] = [];
  const products = validate(productsText, productCsvRowSchema, 'products.csv', errors);
  const variants = validate(variantsText, variantCsvRowSchema, 'variants.csv', errors);
  if (errors.length) return { ok: false, message: t('import.errors'), errors: errors.slice(0, 50) };

  const ready = { products: products.length, variants: variants.length };
  if (fd.get('mode') !== 'run') return { ok: true, message: t('import.valid', ready), ready };

  const { data, error } = await supabase.rpc('admin_import_catalog', {
    p_products: products,
    p_variants: variants,
  });
  if (error) return { ok: false, message: failure(error).message };
  revalidatePath('/products');
  revalidatePath('/stock');
  const r = data as { products: number; variants: number };
  return { ok: true, message: t('import.done', r) };
}
