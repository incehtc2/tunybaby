'use server';

import { storeSettingsSchema } from '@tuny/domain';
import { revalidatePath } from 'next/cache';
import { t } from '@/i18n';
import { failure, formObject, invalid, success, type ActionState } from '@/lib/actions';
import { requireSection } from '@/lib/auth';

export async function saveSettings(_: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireSection('settings');
  const parsed = storeSettingsSchema.safeParse(formObject(fd));
  if (!parsed.success) return invalid(parsed.error);
  const s = parsed.data;
  const { error } = await supabase
    .from('store_settings')
    .update({
      shipping_fee_kurus: s.shipping_fee,
      free_shipping_threshold_kurus: s.free_shipping_threshold,
      return_window_days: s.return_window_days,
      low_stock_threshold: s.low_stock_threshold,
    })
    .eq('id', true);
  if (error) return failure(error);
  revalidatePath('/settings');
  revalidatePath('/stock');
  return success(t('common.saved'));
}
