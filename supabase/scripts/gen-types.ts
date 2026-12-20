/**
 * Migration'lardan Supabase uyumlu `Database` tipi üretir (supabase-js generic biçimi).
 * `supabase gen types typescript` Docker ister; bu betik aynı çıktıyı PGlite ile üretir.
 *
 *   node supabase/scripts/gen-types.ts            → dosyayı yazar
 *   node supabase/scripts/gen-types.ts --check    → güncel değilse hata (CI)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createDb } from '../tests/harness.ts';

const OUT = fileURLToPath(
  new URL('../../packages/domain/src/db/database.types.ts', import.meta.url),
);

const db = await createDb();

const enums = await db.query<{ name: string; values: string[] }>(`
  select t.typname as name, array_agg(e.enumlabel order by e.enumsortorder) as values
  from pg_type t join pg_enum e on e.enumtypid = t.oid
  join pg_namespace n on n.oid = t.typnamespace
  where n.nspname = 'public' group by t.typname order by t.typname`);
const enumNames = new Set(enums.rows.map((e) => e.name));

const cols = await db.query<{
  table: string;
  column: string;
  udt: string;
  nullable: boolean;
  has_default: boolean;
  generated: boolean;
  identity: boolean;
}>(`
  select c.table_name as table, c.column_name as column, c.udt_name as udt,
         c.is_nullable = 'YES' as nullable, c.column_default is not null as has_default,
         c.is_generated = 'ALWAYS' as generated, c.is_identity = 'YES' as identity
  from information_schema.columns c
  join information_schema.tables t on t.table_name = c.table_name and t.table_schema = c.table_schema
  where c.table_schema = 'public' and t.table_type = 'BASE TABLE'
  order by c.table_name, c.ordinal_position`);

const fks = await db.query<{
  table: string;
  name: string;
  columns: string[];
  ref_table: string;
  ref_columns: string[];
}>(`
  select cl.relname as table, con.conname as name,
         array(select a.attname from unnest(con.conkey) k join pg_attribute a on a.attrelid = con.conrelid and a.attnum = k) as columns,
         rcl.relname as ref_table,
         array(select a.attname from unnest(con.confkey) k join pg_attribute a on a.attrelid = con.confrelid and a.attnum = k) as ref_columns
  from pg_constraint con
  join pg_class cl on cl.oid = con.conrelid
  join pg_class rcl on rcl.oid = con.confrelid
  join pg_namespace n on n.oid = cl.relnamespace
  join pg_namespace rn on rn.oid = rcl.relnamespace
  where con.contype = 'f' and n.nspname = 'public' and rn.nspname = 'public'
  order by cl.relname, con.conname`);

const fns = await db.query<{ name: string; args: string; returns: string }>(`
  select p.proname as name, pg_get_function_arguments(p.oid) as args, t.typname as returns
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace join pg_type t on t.oid = p.prorettype
  where n.nspname = 'public' and t.typname <> 'trigger'
    and has_function_privilege('authenticated', p.oid, 'execute')
  order by p.proname`);

function tsType(udt: string): string {
  const isArray = udt.startsWith('_');
  const base = isArray ? udt.slice(1) : udt;
  let t: string;
  if (enumNames.has(base)) t = `Database['public']['Enums']['${base}']`;
  else if (
    [
      'int2',
      'int4',
      'int8',
      'float4',
      'float8',
      'numeric',
      'smallint',
      'integer',
      'bigint',
      'real',
      'double precision',
    ].includes(base)
  )
    t = 'number';
  else if (base === 'bool' || base === 'boolean') t = 'boolean';
  else if (base === 'json' || base === 'jsonb') t = 'Json';
  else t = 'string'; // text, uuid, citext, timestamptz, date, bpchar …
  return isArray ? `${t}[]` : t;
}

const byTable = new Map<string, typeof cols.rows>();
for (const c of cols.rows) byTable.set(c.table, [...(byTable.get(c.table) ?? []), c]);

const ind = (n: number) => '  '.repeat(n);
let out = `/**
 * OTOMATİK ÜRETİLDİ — elle düzenleme. Kaynak: supabase/migrations
 * Yeniden üretmek için: pnpm db:types
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
`;
for (const [table, columns] of byTable) {
  out += `${ind(3)}${table}: {\n`;
  const block = (label: string, mode: 'row' | 'insert' | 'update') => {
    out += `${ind(4)}${label}: {\n`;
    for (const c of columns) {
      if (mode !== 'row' && (c.generated || c.identity)) continue;
      const type = tsType(c.udt) + (c.nullable ? ' | null' : '');
      const optional = mode === 'update' || (mode === 'insert' && (c.nullable || c.has_default));
      out += `${ind(5)}${c.column}${optional ? '?' : ''}: ${type};\n`;
    }
    out += `${ind(4)}};\n`;
  };
  block('Row', 'row');
  block('Insert', 'insert');
  block('Update', 'update');
  const rels = fks.rows.filter((f) => f.table === table);
  out += `${ind(4)}Relationships: [\n`;
  for (const r of rels) {
    out += `${ind(5)}{\n${ind(6)}foreignKeyName: '${r.name}';\n${ind(6)}columns: [${r.columns.map((c) => `'${c}'`).join(', ')}];\n`;
    out += `${ind(6)}isOneToOne: false;\n${ind(6)}referencedRelation: '${r.ref_table}';\n`;
    out += `${ind(6)}referencedColumns: [${r.ref_columns.map((c) => `'${c}'`).join(', ')}];\n${ind(5)}},\n`;
  }
  out += `${ind(4)}];\n${ind(3)}};\n`;
}
out += `${ind(2)}};\n${ind(2)}Views: { [_ in never]: never };\n${ind(2)}Functions: {\n`;
for (const f of fns.rows) {
  const args = f.args
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean)
    .map((a) => {
      const m = /^(?:VARIADIC\s+)?(\w+)\s+(.+)$/i.exec(a);
      if (!m) return null;
      const [, name, type] = m;
      const variadic = /^VARIADIC/i.test(a);
      const base = type!.replace(/^public\./, '').replace(/\[\]$/, '');
      const t = tsType(type!.endsWith('[]') || variadic ? `_${base}` : base);
      return `${name}: ${t}`;
    })
    .filter(Boolean);
  out += `${ind(3)}${f.name}: { Args: ${args.length ? `{ ${args.join('; ')} }` : 'Record<PropertyKey, never>'}; Returns: ${f.returns === 'void' ? 'undefined' : tsType(f.returns)} };\n`;
}
out += `${ind(2)}};\n${ind(2)}Enums: {\n`;
for (const e of enums.rows)
  out += `${ind(3)}${e.name}: ${e.values.map((v) => `'${v}'`).join(' | ')};\n`;
out += `${ind(2)}};\n${ind(2)}CompositeTypes: { [_ in never]: never };\n  };\n};\n\n`;
out += `type PublicSchema = Database['public'];
export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row'];
export type TablesInsert<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Update'];
export type Enums<T extends keyof PublicSchema['Enums']> = PublicSchema['Enums'][T];
`;

await db.close();

if (process.argv.includes('--check')) {
  let current = '';
  try {
    current = readFileSync(OUT, 'utf8');
  } catch {
    /* dosya yok */
  }
  if (current.replace(/\r\n/g, '\n') !== out) {
    process.stderr.write('database.types.ts güncel değil. `pnpm db:types` çalıştırın.\n');
    process.exit(1);
  }
} else {
  writeFileSync(OUT, out);
  process.stdout.write(`Yazıldı: ${OUT}\n`);
}
