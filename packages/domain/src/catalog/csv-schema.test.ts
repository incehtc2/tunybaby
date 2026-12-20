import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { productCsvRowSchema, variantCsvRowSchema } from './csv-schema';

/** Test için minimal CSV ayrıştırıcı (tırnaklı alanları destekler). */
function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let field = '';
  let row: string[] = [];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      field = '';
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field !== '' || row.length) rows.push([...row, field]);
  const [header, ...body] = rows;
  return body.map((r) => Object.fromEntries(header!.map((h, i) => [h, r[i] ?? ''])));
}

const read = (name: string) =>
  readFileSync(
    fileURLToPath(new URL(`../../../../data/templates/${name}`, import.meta.url)),
    'utf8',
  );

describe('CSV şablonları şemaya uyar', () => {
  it('products.csv', () => {
    const rows = parseCsv(read('products.csv'));
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      const res = productCsvRowSchema.safeParse(r);
      expect(res.error?.issues ?? []).toEqual([]);
    }
  });

  it('variants.csv ürünlere bağlanır', () => {
    const products = new Set(parseCsv(read('products.csv')).map((r) => r.slug));
    for (const r of parseCsv(read('variants.csv'))) {
      const res = variantCsvRowSchema.safeParse(r);
      expect(res.error?.issues ?? []).toEqual([]);
      expect(products.has(r.product_slug)).toBe(true);
    }
  });
});

describe('productCsvRowSchema', () => {
  const base = parseCsv(read('products.csv'))[0]!;

  it('fiyatı kuruşa çevirir, listeleri ayırır', () => {
    const r = productCsvRowSchema.parse(base);
    expect(r.price).toBe(34_990);
    expect(r.safety_tags).toEqual(['skin_friendly', 'organic', 'buttonless']);
    expect(r.has_cords).toBe(false);
  });

  it('indirim öncesi fiyat satış fiyatından küçükse reddeder', () => {
    const res = productCsvRowSchema.safeParse({ ...base, compare_at_price: '100.00' });
    expect(res.success).toBe(false);
  });

  it('bilinmeyen güvenlik etiketini reddeder', () => {
    const res = productCsvRowSchema.safeParse({ ...base, safety_tags: 'organic;fireproof' });
    expect(res.success).toBe(false);
  });
});
