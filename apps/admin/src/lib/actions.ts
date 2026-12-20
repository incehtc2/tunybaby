import 'server-only';
import { dbErrorKey } from '@tuny/domain';
import type { z } from 'zod';
import { tDynamic } from '@/i18n';

/** Server action sonucu: useActionState ile formlara döner. */
export type ActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
  /** Formun yeniden render'da sıfırlanması için artan sayaç. */
  stamp?: number;
};

export const initialState: ActionState = { ok: false };

export function success(message: string): ActionState {
  return { ok: true, message, stamp: Date.now() };
}

/** Veritabanı hatası → kullanıcı mesajı. Ham hata metni gösterilmez (iç ayrıntı sızmaz). */
export function failure(
  error: { message?: string; details?: string | null; code?: string } | null,
): ActionState {
  if (error?.code === '23505') return { ok: false, message: tDynamic('errors.duplicate') };
  const key = dbErrorKey(error?.message);
  return { ok: false, message: tDynamic(key, { detail: error?.details ?? '' }) };
}

/** Zod hatalarını alan → mesaj eşlemesine çevirir. */
export function invalid(err: z.ZodError): ActionState {
  const fieldErrors: Record<string, string> = {};
  for (const issue of err.issues) {
    const field = issue.path.join('.') || '_';
    if (!fieldErrors[field])
      fieldErrors[field] = tDynamic(issue.message, undefined, 'validation.invalid');
  }
  return { ok: false, message: tDynamic('validation.invalid'), fieldErrors };
}

/** FormData → düz nesne (aynı ada sahip alanlar dizi olur). */
export function formObject(fd: FormData): Record<string, string | string[]> {
  const out: Record<string, string | string[]> = {};
  for (const [k, v] of fd.entries()) {
    if (typeof v !== 'string' || k.startsWith('$')) continue;
    const prev = out[k];
    if (prev === undefined) out[k] = v;
    else out[k] = Array.isArray(prev) ? [...prev, v] : [prev, v];
  }
  return out;
}

export const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === 'string' ? v : '';
};
