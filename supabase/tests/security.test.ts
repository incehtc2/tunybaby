import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { anon, as, createDb } from './harness';

/**
 * Faz 6 · Güvenlik taraması (spec §9). Şemanın genel güvenlik özellikleri; yeni bir migration
 * bu kurallardan birini bozarsa CI kırılır. Bir istisna gerekiyorsa listeye gerekçesiyle eklenir.
 */

let db: PGlite;
beforeAll(async () => {
  db = await createDb();
});

const names = async (sql: string) => (await db.query<{ n: string }>(sql)).rows.map((r) => r.n);

describe('satır güvenliği (RLS)', () => {
  it('public şemasındaki her tabloda RLS açık', async () => {
    expect(
      await names(`select c.relname as n from pg_class c
        where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and not c.relrowsecurity`),
    ).toEqual([]);
  });

  it('anonim kullanıcıya hiçbir yazma politikası tanımlı değil', async () => {
    expect(
      await names(`select tablename || '.' || policyname as n from pg_policies
        where schemaname = 'public' and cmd <> 'SELECT'
          and (roles && array['anon', 'public']::name[])`),
    ).toEqual([]);
  });

  it('görünümler çağıranın yetkisiyle çalışır (RLS atlanmaz)', async () => {
    expect(
      await names(`select c.relname as n from pg_class c
        where c.relnamespace = 'public'::regnamespace and c.relkind = 'v'
          and not coalesce('security_invoker=true' = any (c.reloptions), false)`),
    ).toEqual([]);
  });

  it('hassas tablolar anonim kullanıcıya hiç okunamaz', async () => {
    const sensitive = [
      'audit_logs',
      'staff_roles',
      'consent_events',
      'child_profiles',
      'addresses',
      'orders',
      'payment_attempts',
      'payment_test_cards',
      'notifications',
      'push_tokens',
      'coupons',
    ];
    for (const table of sensitive) {
      const rows = await as(db, anon, async (tx) => {
        try {
          return (await tx.query(`select 1 from public.${table} limit 1`)).rows.length;
        } catch {
          return 0; // yetki hatası da kabul
        }
      });
      expect({ table, rows }).toEqual({ table, rows: 0 });
    }
  });
});

describe('yetkili (SECURITY DEFINER) fonksiyonlar', () => {
  it('hepsi sabit search_path ile çalışır (şema enjeksiyonuna karşı)', async () => {
    expect(
      await names(`select p.proname as n from pg_proc p
        where p.pronamespace = 'public'::regnamespace and p.prosecdef
          and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')`),
    ).toEqual([]);
  });

  it('anonim kullanıcının çalıştırabildikleri yalnızca misafir akışlarıdır', async () => {
    // Sipariş açma ve ödeme giriş ister (20261223000100). Anonim kullanıcıya kalanlar: sepet teklifi ve
    // önceden verilmiş misafir siparişlerinin sorgu/detay/takip/iadesi; her biri erişim anahtarını denetler.
    // has_staff_role yalnızca false döner.
    expect(
      await names(`select p.proname as n from pg_proc p
        where p.pronamespace = 'public'::regnamespace and p.prosecdef
          and has_function_privilege('anon', p.oid, 'execute') order by 1`),
    ).toEqual([
      'advance_demo_order',
      'get_order_detail',
      'get_order_summary',
      'has_staff_role',
      'lookup_guest_order',
      'quote_cart',
      'request_return',
    ]);
  });

  it('panel fonksiyonları anonim kullanıcıya kapalı', async () => {
    expect(
      await names(`select p.proname as n from pg_proc p
        where p.pronamespace = 'public'::regnamespace
          and (left(p.proname, 6) = 'admin_' or p.proname in ('log_pii_access', 'audit_trigger', 'notify', 'finalize_paid_order'))
          and has_function_privilege('anon', p.oid, 'execute')`),
    ).toEqual([]);
  });

  it('iç yardımcılar giriş yapmış kullanıcıya da kapalı', async () => {
    // Bildirim üretme, denetim kaydı yazma ve ödemeyi kesinleştirme yalnızca sunucu fonksiyonlarının içinden.
    expect(
      await names(`select p.proname as n from pg_proc p
        where p.pronamespace = 'public'::regnamespace
          and p.proname in ('log_pii_access', 'audit_trigger', 'finalize_paid_order', 'notify')
          and has_function_privilege('authenticated', p.oid, 'execute') order by 1`),
    ).toEqual([]);
  });
});
