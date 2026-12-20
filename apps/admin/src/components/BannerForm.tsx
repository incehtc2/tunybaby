'use client';

import { BANNER_LINK_TYPES } from '@tuny/domain';
import { ActionForm, Checkbox, Field, SubmitButton } from '@/components/forms';
import { t } from '@/i18n';
import type { ActionState } from '@/lib/actions';

export interface BannerDefaults {
  id?: string;
  placement?: string;
  title?: string | null;
  image_url?: string;
  image_url_mobile?: string | null;
  alt_text?: string;
  link_type?: string;
  link_target?: string | null;
  starts_at?: string;
  ends_at?: string;
  sort_order?: number;
  is_active?: boolean;
}

export function BannerForm({
  action,
  d = {},
}: {
  action: (s: ActionState, f: FormData) => Promise<ActionState>;
  d?: BannerDefaults;
}) {
  return (
    <ActionForm action={action} className="space-y-4">
      {d.id && <input type="hidden" name="id" value={d.id} />}
      <div className="grid gap-4 md:grid-cols-2">
        <Field
          name="placement"
          label={t('banners.placement')}
          hint={t('banners.placementHint')}
          defaultValue={d.placement ?? 'home_hero'}
          required
        />
        <Field
          name="title"
          label={t('banners.titleField')}
          defaultValue={d.title ?? ''}
          maxLength={80}
          optional={t('common.optional')}
        />
        {/* TODO(spec): §11 banner görseli de ürün görselleri gibi doğrudan yüklenebilmeli; şimdilik adres. */}
        <Field
          name="image_url"
          label={t('banners.image')}
          type="url"
          defaultValue={d.image_url}
          required
        />
        <Field
          name="image_url_mobile"
          label={t('banners.imageMobile')}
          type="url"
          defaultValue={d.image_url_mobile ?? ''}
          optional={t('common.optional')}
        />
        <Field
          name="alt_text"
          label={t('banners.altText')}
          defaultValue={d.alt_text}
          required
          maxLength={200}
          className="md:col-span-2"
        />
        <Field
          name="link_type"
          label={t('banners.linkType')}
          as="select"
          defaultValue={d.link_type ?? 'none'}
        >
          {BANNER_LINK_TYPES.map((l) => (
            <option key={l} value={l}>
              {t(`banners.linkTypes.${l}`)}
            </option>
          ))}
        </Field>
        <Field
          name="link_target"
          label={t('banners.linkTarget')}
          hint={t('banners.linkTargetHint')}
          defaultValue={d.link_target ?? ''}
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
