import type { OrderBadge } from '@tuny/domain';
import type { BadgeTone } from '@/components/ui';

/** Sipariş durumu rozet tonları (spec §5.9). Durum her zaman metinle de verilir. */
export const ORDER_BADGE_TONE: Record<OrderBadge, BadgeTone> = {
  awaitingPayment: 'warning',
  preparing: 'brand',
  shipped: 'brand',
  delivered: 'success',
  returnInProgress: 'warning',
  returned: 'muted',
  cancelled: 'muted',
};
