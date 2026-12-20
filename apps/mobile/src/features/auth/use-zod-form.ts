import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type DefaultValues, type FieldValues, type Resolver } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';

/**
 * React Hook Form + paylaşılan Zod şeması (spec §3.1: doğrulama şeması tek yerde).
 * `errorText` şemanın döndürdüğü i18n anahtarını çevirir.
 */
export function useZodForm<S extends z.ZodType<FieldValues, FieldValues>>(
  schema: S,
  defaultValues: DefaultValues<z.input<S>>,
) {
  const { t } = useTranslation();
  const form = useForm<z.input<S>, unknown, z.output<S>>({
    resolver: zodResolver(schema) as unknown as Resolver<z.input<S>, unknown, z.output<S>>,
    defaultValues,
    mode: 'onTouched',
  });
  const errorText = (name: keyof z.input<S> & string): string | undefined => {
    const msg = form.formState.errors[name]?.message;
    return typeof msg === 'string' ? (t(msg as never) as string) : undefined;
  };
  return { ...form, errorText };
}
