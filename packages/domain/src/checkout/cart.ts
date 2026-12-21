import type { SizeCode } from '../size/size-chart';

/**
 * Sepet satırları (spec §5.7). Sepet cihazda tutulur: çevrimdışıyken de görüntülenebilir.
 * `unitPriceKurus` yalnızca GÖSTERİM içindir; ödeme anında sunucu yeniden hesaplar (spec §3.2).
 */
export interface CartLine {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  colorName: string;
  colorHex: string;
  size: SizeCode;
  artKind: string;
  /** Sepete eklendiği andaki renk fotoğrafı. Eski sepet satırlarında yoktur (yer tutucu gösterilir). */
  imageUrl?: string | null;
  /** Sepete eklendiği andaki fiyat (değişirse kullanıcı uyarılır, spec §5.7, §17). */
  unitPriceKurus: number;
  qty: number;
}

/** Satır başına üst sınır. Sunucu da aynı sınırı uygular (cart_items check, place_order). */
export const MAX_LINE_QTY = 20;

export function addLine(
  lines: readonly CartLine[],
  line: CartLine,
  stockLimit = MAX_LINE_QTY,
): CartLine[] {
  const cap = Math.max(0, Math.min(MAX_LINE_QTY, stockLimit));
  const existing = lines.find((l) => l.variantId === line.variantId);
  if (existing) {
    return lines.map((l) =>
      l.variantId === line.variantId ? { ...l, qty: Math.min(cap, l.qty + line.qty) } : l,
    );
  }
  if (cap === 0) return [...lines];
  return [{ ...line, qty: Math.min(cap, Math.max(1, line.qty)) }, ...lines];
}

export function setLineQty(lines: readonly CartLine[], variantId: string, qty: number): CartLine[] {
  if (qty <= 0) return removeLine(lines, variantId);
  return lines.map((l) =>
    l.variantId === variantId ? { ...l, qty: Math.min(MAX_LINE_QTY, qty) } : l,
  );
}

export function removeLine(lines: readonly CartLine[], variantId: string): CartLine[] {
  return lines.filter((l) => l.variantId !== variantId);
}

export function cartCount(lines: readonly CartLine[]): number {
  return lines.reduce((n, l) => n + l.qty, 0);
}

/** Sunucuya gönderilen asgari sepet: yalnızca varyant ve adet. Fiyat GÖNDERİLMEZ. */
export function toOrderItems(lines: readonly CartLine[]): { variant_id: string; qty: number }[] {
  return lines.map((l) => ({ variant_id: l.variantId, qty: l.qty }));
}
