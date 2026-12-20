'use server';

import { parseTry, shipOrderSchema } from '@tuny/domain';
import { revalidatePath } from 'next/cache';
import { t } from '@/i18n';
import { failure, invalid, str, success, type ActionState } from '@/lib/actions';
import { requireSection } from '@/lib/auth';

const refresh = (id: string) => {
  revalidatePath(`/orders/${id}`);
  revalidatePath('/orders');
  revalidatePath('/returns');
  revalidatePath('/');
};

export async function shipOrder(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('orders');
  const id = str(fd, 'order_id');
  const parsed = shipOrderSchema.safeParse({
    carrier: str(fd, 'carrier'),
    tracking_no: str(fd, 'tracking_no'),
  });
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await supabase.rpc('admin_ship_order', {
    p_order_id: id,
    p_carrier: parsed.data.carrier,
    p_tracking_no: parsed.data.tracking_no,
  });
  if (error) return failure(error);
  refresh(id);
  return success(t('orders.shipped'));
}

export async function markDelivered(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('orders');
  const id = str(fd, 'order_id');
  const { error } = await supabase.rpc('admin_mark_delivered', { p_order_id: id });
  if (error) return failure(error);
  refresh(id);
  return success(t('orders.delivered'));
}

export async function cancelOrder(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('orders');
  const id = str(fd, 'order_id');
  const reason = str(fd, 'reason').trim();
  if (!reason) return { ok: false, fieldErrors: { reason: t('validation.required') } };
  const { error } = await supabase.rpc('admin_cancel_order', {
    p_order_id: id,
    p_reason: reason.slice(0, 300),
  });
  if (error) return failure(error);
  refresh(id);
  return success(t('orders.cancelled'));
}

const RETURN_ACTIONS = new Set(['approve', 'reject', 'mark_received', 'refund']);

export async function updateReturn(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('returns');
  const orderId = str(fd, 'order_id');
  const action = str(fd, 'action');
  if (!RETURN_ACTIONS.has(action)) return failure(null);
  const note = str(fd, 'note').trim();
  if (action === 'reject' && !note)
    return { ok: false, fieldErrors: { note: t('validation.required') } };

  let refund: number | undefined;
  const rawRefund = str(fd, 'refund').trim();
  if (action === 'refund' && rawRefund) {
    try {
      refund = parseTry(rawRefund);
    } catch {
      return { ok: false, fieldErrors: { refund: t('validation.price') } };
    }
  }
  const { error } = await supabase.rpc('admin_update_return', {
    p_return_id: str(fd, 'return_id'),
    p_action: action,
    p_note: note ? note.slice(0, 500) : undefined,
    p_refund_kurus: refund,
  });
  if (error) return failure(error);
  refresh(orderId);
  return success(t('returns.updated'));
}
