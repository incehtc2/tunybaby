import { toCsv } from '@tuny/domain';
import { requireSection } from '@/lib/auth';

const PRODUCT_HEADER = [
  'slug',
  'name',
  'description',
  'category_slug',
  'price',
  'compare_at_price',
  'fabric_composition',
  'closure_type',
  'has_cords',
  'wash_temp_c',
  'care_codes',
  'fit_type',
  'usage_warning',
  'safety_tags',
  'gender',
  'origin_country',
  'is_active',
] as const;
const VARIANT_HEADER = [
  'product_slug',
  'sku',
  'color_name',
  'color_hex',
  'pattern',
  'size_code',
  'price_override',
  'stock_qty',
  'chest_cm',
  'length_cm',
  'sleeve_cm',
] as const;

const lira = (k: number | null) => (k === null ? '' : (k / 100).toFixed(2));

/** Katalog dışa aktarma: içe aktarma şablonuyla aynı sütunlar (tekrar yüklenebilir). */
export async function GET(request: Request) {
  const file =
    new URL(request.url).searchParams.get('file') === 'variants' ? 'variants' : 'products';
  const { supabase } = await requireSection(file === 'variants' ? 'stock' : 'products');

  let csv: string;
  if (file === 'products') {
    const { data, error } = await supabase
      .from('products')
      .select('*, categories(slug)')
      .order('slug');
    if (error) return new Response(null, { status: 500 });
    csv = toCsv(
      PRODUCT_HEADER,
      data.map((p) => ({
        ...p,
        category_slug: p.categories?.slug,
        price: lira(p.price_kurus),
        compare_at_price: lira(p.compare_at_kurus),
      })),
    );
  } else {
    const { data, error } = await supabase
      .from('product_variants')
      .select('*, products(slug), product_colors(name, hex, pattern)')
      .order('sku');
    if (error) return new Response(null, { status: 500 });
    csv = toCsv(
      VARIANT_HEADER,
      data.map((v) => ({
        ...v,
        product_slug: v.products?.slug,
        color_name: v.product_colors?.name,
        color_hex: v.product_colors?.hex,
        pattern: v.product_colors?.pattern,
        size_code: v.size,
        price_override: lira(v.price_override_kurus),
      })),
    );
  }
  const stamp = new Date().toISOString().slice(0, 10);
  // BOM: Excel'in UTF-8 Türkçe karakterleri doğru açması için.
  return new Response(String.fromCharCode(0xfeff) + csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="tuny-${file}-${stamp}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
