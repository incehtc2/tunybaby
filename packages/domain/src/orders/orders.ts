import { z } from 'zod';

/**
 * Sipariş sonrası kurallar (spec §5.9, §5.10). İade uygunluğu ve iade tutarı sunucuda
 * (`request_return`) da aynı kuralla doğrulanır; burada arayüz için gösterilir.
 */

export type OrderStatus =
  | 'awaiting_payment'
  | 'preparing'
  | 'shipped'
  | 'delivered'
  | 'return_in_progress'
  | 'returned'
  | 'cancelled';

export type ShipmentStatus =
  'preparing' | 'shipped' | 'out_for_delivery' | 'delivered' | 'returned';
export type ReturnStatus =
  'requested' | 'approved' | 'rejected' | 'in_transit' | 'received' | 'refunded';
export type ReturnReason = 'size_mismatch' | 'not_liked' | 'damaged' | 'wrong_item';

export const RETURN_REASONS: readonly ReturnReason[] = [
  'size_mismatch',
  'not_liked',
  'damaged',
  'wrong_item',
];

/** Liste rozeti (spec §5.9: Hazırlanıyor, Kargoda, Teslim edildi, İade süreci). */
export type OrderBadge =
  | 'awaitingPayment'
  | 'preparing'
  | 'shipped'
  | 'delivered'
  | 'returnInProgress'
  | 'returned'
  | 'cancelled';

export function orderBadge(status: OrderStatus): OrderBadge {
  switch (status) {
    case 'awaiting_payment':
      return 'awaitingPayment';
    case 'preparing':
      return 'preparing';
    case 'shipped':
      return 'shipped';
    case 'delivered':
      return 'delivered';
    case 'return_in_progress':
      return 'returnInProgress';
    case 'returned':
      return 'returned';
    case 'cancelled':
      return 'cancelled';
  }
}

// ---------------------------------------------------------------------------
// Zaman çizelgesi (kargo takibi ve iade takibi, spec §5.9, §5.10)
// ---------------------------------------------------------------------------

export interface TimelineEvent {
  status: string;
  at: string;
}

export interface TimelineStep<S extends string> {
  status: S;
  state: 'done' | 'current' | 'upcoming';
  at: string | null;
}

export const SHIPMENT_STEPS: readonly ShipmentStatus[] = [
  'preparing',
  'shipped',
  'out_for_delivery',
  'delivered',
];
export const RETURN_STEPS: readonly ReturnStatus[] = [
  'requested',
  'approved',
  'in_transit',
  'received',
  'refunded',
];

/**
 * Sabit adım listesi + gerçekleşen olaylardan zaman çizelgesi. Son gerçekleşen adım "current";
 * son adım gerçekleştiyse o da "done".
 */
export function buildTimeline<S extends string>(
  steps: readonly S[],
  events: readonly TimelineEvent[],
): TimelineStep<S>[] {
  const at = new Map(events.map((e) => [e.status, e.at]));
  let lastIdx = -1;
  steps.forEach((s, i) => {
    if (at.has(s)) lastIdx = i;
  });
  return steps.map((status, i) => ({
    status,
    at: at.get(status) ?? null,
    state:
      i < lastIdx || (i === lastIdx && i === steps.length - 1)
        ? 'done'
        : i === lastIdx
          ? 'current'
          : 'upcoming',
  }));
}

// ---------------------------------------------------------------------------
// İade (spec §5.10, §18: 14 gün cayma hakkı, iade kargosu ücretsiz)
// ---------------------------------------------------------------------------

export const RETURN_WINDOW_DAYS = 14;

export type ReturnEligibility =
  | { eligible: true; daysLeft: number }
  | {
      eligible: false;
      reason: 'not_delivered' | 'window_expired' | 'already_returned' | 'return_open';
    };

export function returnEligibility(input: {
  status: OrderStatus;
  deliveredAt: string | null;
  hasOpenReturn: boolean;
  returnableQty: number;
  now?: Date;
  windowDays?: number;
}): ReturnEligibility {
  const now = input.now ?? new Date();
  const windowDays = input.windowDays ?? RETURN_WINDOW_DAYS;
  if (input.hasOpenReturn) return { eligible: false, reason: 'return_open' };
  if (input.returnableQty <= 0) return { eligible: false, reason: 'already_returned' };
  if (
    !input.deliveredAt ||
    !['delivered', 'return_in_progress', 'returned'].includes(input.status)
  ) {
    return { eligible: false, reason: 'not_delivered' };
  }
  const deadline = new Date(input.deliveredAt).getTime() + windowDays * 86_400_000;
  const msLeft = deadline - now.getTime();
  if (msLeft <= 0) return { eligible: false, reason: 'window_expired' };
  return { eligible: true, daysLeft: Math.ceil(msLeft / 86_400_000) };
}

/** İade tutarı: iade edilen kalemlerin birim fiyatı × adet (indirim payı TODO(spec)). */
export function refundAmount(items: readonly { unitPriceKurus: number; qty: number }[]): number {
  return items.reduce((s, i) => s + i.unitPriceKurus * i.qty, 0);
}

export const returnRequestSchema = z
  .object({
    items: z
      .array(z.object({ orderItemId: z.string(), qty: z.number().int().min(1) }))
      .min(1, 'validation.returnItems'),
    reason: z.enum(['size_mismatch', 'not_liked', 'damaged', 'wrong_item']),
    note: z.string().trim().max(500, 'validation.noteMax').optional(),
    photoUrls: z.array(z.string()).max(4),
  })
  // Hasarlı üründe fotoğraf zorunlu (spec §5.10). Veritabanında da CHECK kısıtı var.
  .refine((v) => v.reason !== 'damaged' || v.photoUrls.length > 0, {
    message: 'validation.returnPhotoRequired',
    path: ['photoUrls'],
  });

export type ReturnRequestInput = z.input<typeof returnRequestSchema>;

// ---------------------------------------------------------------------------
// Değerlendirme (spec §1.1: "Çocuğum X boyunda ve Y kilo, bu beden uydu mu?")
// ---------------------------------------------------------------------------

export const reviewSchema = z.object({
  rating: z.number().int().min(1, 'validation.rating').max(5),
  title: z.string().trim().max(80).optional(),
  body: z.string().trim().min(10, 'validation.reviewBodyMin').max(2000),
  fit: z.enum(['small', 'true_to_size', 'large']),
  childHeightCm: z.number().min(40).max(120).nullable(),
  childWeightKg: z.number().min(1.5).max(30).nullable(),
});
export type ReviewInput = z.input<typeof reviewSchema>;
