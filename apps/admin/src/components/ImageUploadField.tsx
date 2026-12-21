'use client';

import { useId, useState, type DragEvent } from 'react';
import { useFieldError } from '@/components/forms';
import { buttonClass, inputClass } from '@/components/ui';
import { t } from '@/i18n';
import { createClient } from '@/lib/supabase/client';
import { IMAGE_ACCEPT, IMAGE_BUCKET, imageFileProblem, storagePath } from '@/lib/upload';

/**
 * Görsel alanı: sürükle-bırak veya dosya seç ile Supabase Storage'a yükler, adresi forma yazar. Önizleme
 * gösterir; istenirse adres elle de yapıştırılabilir. Form değeri `name` adlı metin alanıdır (server action
 * mevcut doğrulamayla çalışır).
 */
export function ImageUploadField({
  name,
  label,
  defaultValue,
  folder,
  hint,
  optional,
  required,
  previewAspect = '16 / 7',
}: {
  name: string;
  label: string;
  defaultValue?: string | null;
  folder: string;
  hint?: string;
  optional?: string;
  required?: boolean;
  previewAspect?: string;
}) {
  const id = useId();
  const error = useFieldError(name);
  const [url, setUrl] = useState(defaultValue ?? '');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [over, setOver] = useState(false);

  async function upload(file: File | undefined) {
    if (!file) return;
    const p = imageFileProblem(file);
    if (p) {
      setProblem(p === 'type' ? t('upload.wrongType') : t('upload.tooLarge'));
      return;
    }
    setProblem(null);
    setBusy(true);
    try {
      const supabase = createClient();
      const path = storagePath(folder, file, crypto.randomUUID());
      const { error: upErr } = await supabase.storage
        .from(IMAGE_BUCKET)
        .upload(path, file, { contentType: file.type, cacheControl: '31536000' });
      if (upErr) {
        setProblem(t('products.uploadError'));
        return;
      }
      setUrl(supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl);
    } finally {
      setBusy(false);
    }
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    void upload(e.dataTransfer.files[0]);
  };

  const describedBy = [hint ? `${id}-hint` : null, error || problem ? `${id}-err` : null]
    .filter(Boolean)
    .join(' ');

  return (
    <div>
      <label htmlFor={`${id}-url`} className="mb-1 block text-sm font-semibold text-ink">
        {label}
        {optional && <span className="ml-1 font-normal text-ink-3">({optional})</span>}
      </label>
      <div
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('Files')) {
            e.preventDefault();
            setOver(true);
          }
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={`overflow-hidden rounded-lg border-2 border-dashed ${over ? 'border-accent bg-primary-subtle' : 'border-line-strong bg-surface'}`}
      >
        {url ? (
          // Panel önizlemesi; adres Supabase Storage veya demo görsel deposu.
          <img
            src={url}
            alt={t('upload.preview')}
            className="w-full object-cover"
            style={{ aspectRatio: previewAspect }}
          />
        ) : (
          <div
            className="flex items-center justify-center text-sm text-ink-3"
            style={{ aspectRatio: previewAspect }}
          >
            {t('upload.empty')}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 border-t border-line bg-raised p-2">
          <input
            id={`${id}-file`}
            type="file"
            accept={IMAGE_ACCEPT.join(',')}
            className="sr-only"
            onChange={(e) => {
              void upload(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <label htmlFor={`${id}-file`} className={`${buttonClass.secondary} cursor-pointer`}>
            {busy ? t('products.uploading') : url ? t('upload.replace') : t('upload.choose')}
          </label>
          <span className="text-xs text-ink-3">{t('upload.dropHint')}</span>
        </div>
      </div>
      <input
        id={`${id}-url`}
        name={name}
        type="url"
        value={url}
        required={required}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="https://…"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={`${inputClass} mt-2 text-xs`}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-ink-3">
          {hint}
        </p>
      )}
      {(error || problem) && (
        <p id={`${id}-err`} role="alert" className="mt-1 text-xs text-error">
          {problem ?? error}
        </p>
      )}
    </div>
  );
}
