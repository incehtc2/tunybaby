import { tr } from './tr';

type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>;
}[keyof T & string];

export type MessageKey = Leaves<typeof tr>;

function lookup(key: string): string | undefined {
  let cur: unknown = tr;
  for (const part of key.split('.')) {
    if (cur && typeof cur === 'object' && part in cur) cur = (cur as Record<string, unknown>)[part];
    else return undefined;
  }
  return typeof cur === 'string' ? cur : undefined;
}

function interpolate(s: string, vars?: Record<string, string | number>): string {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`));
}

/** Tip güvenli çeviri. */
export function t(key: MessageKey, vars?: Record<string, string | number>): string {
  return interpolate(lookup(key) ?? key, vars);
}

/**
 * Çalışma anında gelen anahtarlar için (veritabanı hata kodu, zod mesajı, enum değeri).
 * Bilinmeyen anahtar `fallback` anahtarına düşer; ham kod kullanıcıya gösterilmez.
 */
export function tDynamic(
  key: string,
  vars?: Record<string, string | number>,
  fallback: MessageKey = 'errors.generic',
): string {
  return interpolate(lookup(key) ?? lookup(fallback) ?? key, vars);
}
