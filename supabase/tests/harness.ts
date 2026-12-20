/**
 * Docker gerektirmeden migration ve RLS testi: PGlite (WASM Postgres) üzerinde Supabase'in
 * auth şeması ve rolleri (anon, authenticated, service_role) taklit edilir.
 * Gerçek Supabase'deki davranışla aynı kalması için yalnızca migration'ların dayandığı yüzey taklit edilir.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PGlite, type Transaction } from '@electric-sql/pglite';
import { citext } from '@electric-sql/pglite/contrib/citext';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';

const SUPABASE_SHIM = /* sql */ `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;

  create schema auth;
  create schema extensions;
  grant usage on schema extensions to anon, authenticated, service_role;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text unique,
    raw_user_meta_data jsonb,
    created_at timestamptz not null default now()
  );
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;

  grant usage on schema public, auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  -- Supabase varsayılanı: public şemasındaki yeni nesneler API rollerine açılır, RLS sınırlar.
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;

const migrationsDir = fileURLToPath(new URL('../migrations/', import.meta.url));

export async function createDb(): Promise<PGlite> {
  const db = await PGlite.create({ extensions: { citext, pg_trgm } });
  await db.exec(SUPABASE_SHIM);
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const f of files) {
    try {
      await db.exec(readFileSync(migrationsDir + f, 'utf8'));
    } catch (e) {
      throw new Error(`Migration başarısız: ${f}\n${(e as Error).message}`, { cause: e });
    }
  }
  return db;
}

/** Süper kullanıcı (migration sahibi) olarak yeni auth kullanıcısı oluşturur. */
export async function createUser(
  db: PGlite,
  email: string,
  meta: Record<string, unknown> = {},
): Promise<string> {
  const r = await db.query<{ id: string }>(
    'insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id',
    [email, JSON.stringify(meta)],
  );
  return r.rows[0]!.id;
}

type Who = { role: 'anon' } | { role: 'authenticated'; uid: string };

/**
 * Verilen kimlikle bir işlem çalıştırır ve her zaman geri alır (testler birbirini etkilemez),
 * `commit: true` verilirse kalıcı yapar.
 */
export async function as<T>(
  db: PGlite,
  who: Who,
  fn: (tx: Transaction) => Promise<T>,
  opts: { commit?: boolean } = {},
): Promise<T> {
  let result!: T;
  const rollback = Symbol('rollback');
  try {
    await db.transaction(async (tx) => {
      await tx.exec(`set local role ${who.role}`);
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [
        who.role === 'authenticated' ? who.uid : '',
      ]);
      result = await fn(tx);
      if (!opts.commit) throw rollback;
    });
  } catch (e) {
    if (e !== rollback) throw e;
  }
  return result;
}

export const user = (uid: string): Who => ({ role: 'authenticated', uid });
export const anon: Who = { role: 'anon' };

/** Migration + seed uygulanmış veritabanı (katalog testleri için). */
export async function createSeededDb(): Promise<PGlite> {
  const db = await createDb();
  await db.exec(readFileSync(fileURLToPath(new URL('../seed.sql', import.meta.url)), 'utf8'));
  return db;
}
