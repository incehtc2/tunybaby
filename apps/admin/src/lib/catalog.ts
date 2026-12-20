import 'server-only';
import type { ServerClient } from './supabase/server';

/** Kategori seçenekleri: "Üst › Alt" biçiminde, sıralı. */
export async function categoryOptions(supabase: ServerClient) {
  const { data } = await supabase
    .from('categories')
    .select('id, name_tr, parent_id, sort_order')
    .order('sort_order');
  const rows = data ?? [];
  const byId = new Map(rows.map((c) => [c.id, c]));
  return rows
    .map((c) => {
      const parent = c.parent_id ? byId.get(c.parent_id) : undefined;
      return { id: c.id, label: parent ? `${parent.name_tr} › ${c.name_tr}` : c.name_tr };
    })
    .sort((a, b) => a.label.localeCompare(b.label, 'tr'));
}
