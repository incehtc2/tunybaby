'use server';

import { parseStockCsv } from '@tuny/domain';
import { revalidatePath } from 'next/cache';
import { t, tDynamic } from '@/i18n';
import { failure, type ActionState } from '@/lib/actions';
import { requireSection } from '@/lib/auth';

async function apply(items: { sku: string; stock_qty: number }[]): Promise<ActionState> {
  const { supabase } = await requireSection('stock');
  if (items.length === 0)
    return { ok: true, message: t('stock.saved', { updated: 0, alerts: 0 }), stamp: Date.now() };
  const { data, error } = await supabase.rpc('admin_bulk_set_stock', { p_items: items });
  if (error) return failure(error);
  const r = data as { updated: number; stock_alerts_sent: number };
  revalidatePath('/stock');
  revalidatePath('/');
  return {
    ok: true,
    message: t('stock.saved', { updated: r.updated, alerts: r.stock_alerts_sent }),
    stamp: Date.now(),
  };
}

/** Tablodaki yalnızca değişen satırlar gönderilir (orijinal değer gizli alanda). */
export async function saveStockTable(_: ActionState, fd: FormData): Promise<ActionState> {
  const items: { sku: string; stock_qty: number }[] = [];
  const fieldErrors: Record<string, string> = {};
  for (const sku of fd.getAll('sku').map(String)) {
    const raw = String(fd.get(`qty_${sku}`) ?? '').trim();
    const orig = String(fd.get(`orig_${sku}`) ?? '');
    if (raw === orig) continue;
    if (!/^\d{1,6}$/.test(raw)) {
      fieldErrors[`qty_${sku}`] = t('validation.stockQty');
      continue;
    }
    items.push({ sku, stock_qty: Number(raw) });
  }
  if (Object.keys(fieldErrors).length)
    return { ok: false, message: t('validation.stockQty'), fieldErrors };
  return apply(items);
}

export async function uploadStockCsv(_: ActionState, fd: FormData): Promise<ActionState> {
  const file = fd.get('file');
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: t('csv.empty') };
  if (file.size > 1024 * 1024) return { ok: false, message: t('errors.too_many_items') };
  const { items, errors } = parseStockCsv(await file.text());
  if (errors.length) {
    const first = errors
      .slice(0, 5)
      .map((e) => `#${e.line}: ${tDynamic(e.message, undefined, 'validation.invalid')}`)
      .join(' · ');
    return { ok: false, message: first };
  }
  return apply(items);
}
