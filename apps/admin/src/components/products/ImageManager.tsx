'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition, type DragEvent } from 'react';
import { buttonClass, inputClass } from '@/components/ui';
import { t } from '@/i18n';
import { createClient } from '@/lib/supabase/client';
import { IMAGE_ACCEPT, IMAGE_BUCKET, IMAGE_MAX_BYTES } from '@/lib/upload';

export interface ImageRow {
  id: string;
  url: string;
  alt_text: string;
  color_id: string | null;
  sort_order: number;
}

const ACCEPT: readonly string[] = IMAGE_ACCEPT;
const MAX_BYTES = IMAGE_MAX_BYTES;
const BUCKET = IMAGE_BUCKET;

function readSize(file: File): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve(null);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

/**
 * Çoklu görsel yükleme (sürükle-bırak), sıralama ve alternatif metin (spec §11, §7).
 * Yükleme personelin oturumuyla doğrudan depoya yapılır; yetki depo politikasındadır (admin, editor).
 */
export function ImageManager({
  productId,
  productName,
  colors,
  initial,
}: {
  productId: string;
  productName: string;
  colors: { id: string; name: string }[];
  initial: ImageRow[];
}) {
  const supabase = createClient();
  const router = useRouter();
  const [images, setImages] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  async function upload(files: FileList | File[]) {
    setError(null);
    setBusy(true);
    try {
      let order = images.length;
      for (const file of Array.from(files)) {
        if (!ACCEPT.includes(file.type) || file.size > MAX_BYTES) {
          setError(t('products.uploadError'));
          continue;
        }
        const ext = file.type.split('/')[1];
        const path = `${productId}/${crypto.randomUUID()}.${ext}`;
        const up = await supabase.storage
          .from(BUCKET)
          .upload(path, file, { contentType: file.type, cacheControl: '31536000' });
        if (up.error) {
          setError(t('products.uploadError'));
          continue;
        }
        const url = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
        const size = await readSize(file);
        const { data, error: insErr } = await supabase
          .from('product_images')
          .insert({
            product_id: productId,
            url,
            alt_text: productName,
            sort_order: order++,
            width: size?.width,
            height: size?.height,
          })
          .select('id, url, alt_text, color_id, sort_order')
          .single();
        if (insErr || !data) {
          setError(t('products.uploadError'));
          continue;
        }
        setImages((prev) => [...prev, data]);
      }
    } finally {
      setBusy(false);
      startTransition(() => router.refresh());
    }
  }

  async function persistOrder(next: ImageRow[]) {
    setImages(next);
    const results = await Promise.all(
      next.map((img, i) =>
        img.sort_order === i
          ? null
          : supabase.from('product_images').update({ sort_order: i }).eq('id', img.id),
      ),
    );
    if (results.some((r) => r?.error)) setError(t('errors.generic'));
    setImages(next.map((img, i) => ({ ...img, sort_order: i })));
  }

  function move(id: string, delta: number) {
    const i = images.findIndex((x) => x.id === id);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= images.length) return;
    const next = [...images];
    [next[i], next[j]] = [next[j]!, next[i]!];
    void persistOrder(next);
  }

  function onDropOnItem(targetId: string) {
    if (!dragId || dragId === targetId) return;
    const next = images.filter((x) => x.id !== dragId);
    const target = next.findIndex((x) => x.id === targetId);
    next.splice(
      target,
      0,
      images.find((x) => x.id === dragId)!,
    );
    setDragId(null);
    void persistOrder(next);
  }

  async function updateField(id: string, patch: Partial<Pick<ImageRow, 'alt_text' | 'color_id'>>) {
    if (patch.alt_text !== undefined && patch.alt_text.trim().length < 3) {
      setError(t('validation.altText'));
      return;
    }
    const { error: e } = await supabase.from('product_images').update(patch).eq('id', id);
    if (e) setError(t('errors.generic'));
    else setImages((prev) => prev.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  }

  async function remove(img: ImageRow) {
    if (!window.confirm(t('common.confirm'))) return;
    const { error: e } = await supabase.from('product_images').delete().eq('id', img.id);
    if (e) {
      setError(t('errors.generic'));
      return;
    }
    const marker = `/object/public/${BUCKET}/`;
    const idx = img.url.indexOf(marker);
    if (idx >= 0) await supabase.storage.from(BUCKET).remove([img.url.slice(idx + marker.length)]);
    await persistOrder(images.filter((x) => x.id !== img.id));
  }

  const onZoneDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (e.dataTransfer.files.length) void upload(e.dataTransfer.files);
  };

  return (
    <div>
      <p className="mb-3 text-sm text-ink-2">{t('products.imagesHint')}</p>
      <div
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('Files')) {
            e.preventDefault();
            setOver(true);
          }
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onZoneDrop}
        className={`mb-4 rounded-card border-2 border-dashed p-6 text-center ${over ? 'border-accent bg-primary-subtle' : 'border-line-strong'}`}
      >
        <input
          ref={fileRef}
          id="image-upload"
          type="file"
          accept={ACCEPT.join(',')}
          multiple
          className="sr-only"
          onChange={(e) => e.target.files && void upload(e.target.files)}
        />
        <label htmlFor="image-upload" className={`${buttonClass.secondary} cursor-pointer`}>
          {busy ? t('products.uploading') : t('products.dropHere')}
        </label>
      </div>
      <p role="alert" aria-live="polite" className="mb-3 text-sm text-error empty:hidden">
        {error ?? ''}
      </p>

      {images.length === 0 ? (
        <p className="text-sm text-ink-3">{t('products.noImages')}</p>
      ) : (
        <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {images.map((img, i) => (
            <li
              key={img.id}
              draggable
              onDragStart={() => setDragId(img.id)}
              onDragOver={(e) => dragId && e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onDropOnItem(img.id);
              }}
              className={`rounded-card border bg-raised p-3 ${dragId === img.id ? 'border-accent opacity-60' : 'border-line'}`}
            >
              <div
                className="relative aspect-[3/4] overflow-hidden rounded-lg bg-surface"
                title={t('products.dragToSort')}
              >
                {/* Panel önizlemesi: next/image yerine düz img (uzak depo adresi, optimizasyon gereksiz). */}
                <img
                  src={img.url}
                  alt={img.alt_text}
                  className="size-full cursor-grab object-cover"
                />
                <span className="absolute top-2 left-2 rounded-pill bg-raised px-2 text-xs font-semibold">
                  {i + 1}
                </span>
              </div>
              <label className="mt-2 block text-xs font-semibold" htmlFor={`alt-${img.id}`}>
                {t('products.altText')}
              </label>
              <input
                id={`alt-${img.id}`}
                defaultValue={img.alt_text}
                maxLength={200}
                onBlur={(e) =>
                  e.target.value !== img.alt_text &&
                  void updateField(img.id, { alt_text: e.target.value })
                }
                className={`${inputClass} px-2 py-1 text-sm`}
              />
              <label className="mt-2 block text-xs font-semibold" htmlFor={`color-${img.id}`}>
                {t('products.imageColor')}
              </label>
              <select
                id={`color-${img.id}`}
                defaultValue={img.color_id ?? ''}
                onChange={(e) => void updateField(img.id, { color_id: e.target.value || null })}
                className={`${inputClass} px-2 py-1 text-sm`}
              >
                <option value="">{t('products.anyColor')}</option>
                {colors.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <div className="mt-2 flex gap-1">
                <button
                  type="button"
                  className={buttonClass.ghost}
                  onClick={() => move(img.id, -1)}
                  disabled={i === 0}
                  aria-label={`${t('products.moveUp')} ${i + 1}`}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={buttonClass.ghost}
                  onClick={() => move(img.id, 1)}
                  disabled={i === images.length - 1}
                  aria-label={`${t('products.moveDown')} ${i + 1}`}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className={`${buttonClass.ghost} ml-auto text-error`}
                  onClick={() => void remove(img)}
                >
                  {t('common.delete')}
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
