import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ADMIN_SECTIONS, STAFF_ROLES } from '@tuny/domain';
import { describe, expect, it } from 'vitest';
import { t, tDynamic } from './index';
import { tr } from './tr';

describe('t', () => {
  it('değişkenleri yerleştirir', () => {
    expect(t('dashboard.range', { days: 7 })).toBe('Son 7 gün');
  });
  it('eksik değişkeni olduğu gibi bırakır', () => {
    expect(t('dashboard.range')).toBe('Son {days} gün');
  });
});

describe('tDynamic', () => {
  it('bilinmeyen anahtar genel hataya düşer; ham kod gösterilmez', () => {
    expect(tDynamic('errors.bilinmeyen_kod')).toBe(tr.errors.generic);
  });
  it('detay değişkenini yerleştirir', () => {
    expect(tDynamic('errors.unknown_sku', { detail: 'TB-X-Y-0-3M' })).toContain('TB-X-Y-0-3M');
  });
});

describe('metin kapsamı', () => {
  it('her menü bölümü ve rolün metni var', () => {
    for (const s of ADMIN_SECTIONS) expect(tr.nav[s]).toBeTruthy();
    for (const r of STAFF_ROLES) expect(tr.roles[r]).toBeTruthy();
  });

  it('panelin çağırdığı veritabanı fonksiyonlarındaki her hata kodunun Türkçe karşılığı var', () => {
    const dir = fileURLToPath(new URL('../../../../supabase/migrations/', import.meta.url));
    const sql = readFileSync(dir + readdirSync(dir).find((f) => f.includes('_admin'))!, 'utf8');
    const codes = new Set([...sql.matchAll(/raise exception '([a-z_]+)'/g)].map((m) => m[1]!));
    expect(codes.size).toBeGreaterThan(10);
    const missing = [...codes].filter((c) => !(c in tr.errors));
    expect(missing).toEqual([]);
  });
});
