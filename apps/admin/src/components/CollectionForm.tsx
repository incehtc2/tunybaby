'use client';

import { ActionForm, Checkbox, Field, SubmitButton } from '@/components/forms';
import { ImageUploadField } from '@/components/ImageUploadField';
import { t } from '@/i18n';
import type { ActionState } from '@/lib/actions';

export interface CollectionDefaults {
  id?: string;
  title?: string;
  slug?: string;
  subtitle?: string | null;
  cover_url?: string | null;
  cover_alt?: string | null;
  sort_order?: number;
  starts_at?: string;
  ends_at?: string;
  is_active?: boolean;
}

export function CollectionForm({
  action,
  d = {},
}: {
  action: (s: ActionState, f: FormData) => Promise<ActionState>;
  d?: CollectionDefaults;
}) {
  return (
    <ActionForm action={action} className="space-y-4">
      {d.id && <input type="hidden" name="id" value={d.id} />}
      <div className="grid gap-4 md:grid-cols-2">
        <Field
          name="title"
          label={t('collections.titleField')}
          defaultValue={d.title}
          required
          maxLength={80}
        />
        <Field
          name="slug"
          label={t('collections.slug')}
          hint={t('products.slugHint')}
          defaultValue={d.slug}
          required
        />
        <Field
          name="subtitle"
          label={t('collections.subtitle')}
          defaultValue={d.subtitle ?? ''}
          maxLength={160}
          optional={t('common.optional')}
          className="md:col-span-2"
        />
        <ImageUploadField
          name="cover_url"
          label={t('collections.cover')}
          hint={t('collections.coverHint')}
          folder="collections"
          defaultValue={d.cover_url}
          optional={t('common.optional')}
          previewAspect="16 / 9"
        />
        <Field
          name="cover_alt"
          label={t('collections.coverAlt')}
          defaultValue={d.cover_alt ?? ''}
          maxLength={200}
          optional={t('common.optional')}
        />
        <Field
          name="starts_at"
          label={t('common.startsAt')}
          type="datetime-local"
          defaultValue={d.starts_at}
          optional={t('common.optional')}
        />
        <Field
          name="ends_at"
          label={t('common.endsAt')}
          type="datetime-local"
          defaultValue={d.ends_at}
          optional={t('common.optional')}
        />
        <Field
          name="sort_order"
          label={t('common.sortOrder')}
          type="number"
          min={0}
          max={999}
          defaultValue={String(d.sort_order ?? 0)}
        />
      </div>
      <Checkbox name="is_active" label={t('common.active')} defaultChecked={d.is_active} />
      <SubmitButton pendingLabel={t('common.saving')}>{t('common.save')}</SubmitButton>
    </ActionForm>
  );
}
