import type { BadgeTone } from '@/components/ui';

export const orderTone: Record<string, BadgeTone> = {
  awaiting_payment: 'warning',
  preparing: 'primary',
  shipped: 'info',
  delivered: 'success',
  return_in_progress: 'warning',
  returned: 'neutral',
  cancelled: 'error',
};
export const paymentTone: Record<string, BadgeTone> = {
  pending: 'warning',
  paid: 'success',
  failed: 'error',
  refunded: 'neutral',
  partially_refunded: 'neutral',
};
export const returnTone: Record<string, BadgeTone> = {
  requested: 'warning',
  approved: 'primary',
  rejected: 'error',
  in_transit: 'info',
  received: 'primary',
  refunded: 'success',
};

export const PAGE_SIZE = 25;

export function pageParam(v: string | undefined): number {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 && n < 10000 ? n : 1;
}
