// @ts-check
/**
 * Lucide ikonlarını tek tek içe aktaran `src/components/ui/icons.ts` modülünü üretir.
 *
 * Neden: `import { Heart } from 'lucide-react-native'` Metro'da tüm kütüphaneyi (5.000+ ikon) pakete
 * ekler. Her ikonu kendi dosyasından içe aktarınca yalnızca kullanılanlar pakete girer (spec §8).
 *
 *   node scripts/gen-icons.mjs           → kaynak koddaki ikon kullanımlarını toplar, icons.ts'i yazar
 *   node scripts/gen-icons.mjs --migrate → ek olarak 'lucide-react-native' importlarını '@/components/ui/icons'a taşır
 *   node scripts/gen-icons.mjs --check   → icons.ts güncel değilse hata (CI)
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const srcDir = join(root, 'src');
const outFile = join(srcDir, 'components', 'ui', 'icons.ts');
const require = createRequire(join(root, 'package.json'));
const lucideIndex = join(
  dirname(require.resolve('lucide-react-native')),
  '..',
  'esm',
  'lucide-react-native.mjs',
);

// Lucide indeksinden ad → dosya eşlemesi ("export { default as Heart, ... } from './icons/heart.mjs'")
const index = readFileSync(lucideIndex, 'utf8');
/** @type {Map<string, string>} */
const fileOf = new Map();
for (const m of index.matchAll(/export \{([^}]+)\} from '\.\/icons\/([a-z0-9-]+)\.mjs'/g)) {
  for (const part of m[1].split(',')) {
    const name = /default as (\w+)/.exec(part)?.[1];
    if (name) fileOf.set(name, m[2]);
  }
}

/** @param {string} dir @returns {string[]} */
function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
}

const files = walk(srcDir).filter((f) => f !== outFile);
const IMPORT_RE = /import \{([^}]+)\} from '(lucide-react-native|@\/components\/ui\/icons)';/g;
const used = new Set();
for (const f of files) {
  for (const m of readFileSync(f, 'utf8').matchAll(IMPORT_RE)) {
    for (const raw of m[1].split(',')) {
      // "Search as SearchIcon" → "Search"
      const n = raw
        .trim()
        .replace(/^type\s+/, '')
        .split(/\s+as\s+/)[0];
      if (n && n !== 'LucideIcon' && n !== 'LucideProps') used.add(n);
    }
  }
}

const names = [...used].sort();
const missing = names.filter((n) => !fileOf.has(n));
if (missing.length) {
  process.stderr.write(`Lucide'de bulunamayan ikon: ${missing.join(', ')}\n`);
  process.exit(1);
}

const out = `/**
 * OTOMATİK ÜRETİLDİ: node scripts/gen-icons.mjs
 * İkonlar tek tek içe aktarılır; böylece pakete yalnızca kullanılanlar girer (spec §8).
 * Yeni ikon: kullanan dosyada '@/components/ui/icons'tan içe aktarın ve betiği çalıştırın.
 */
export type { LucideIcon, LucideProps } from 'lucide-react-native';
${names.map((n) => `export { default as ${n} } from 'lucide-react-native/icons/${fileOf.get(n)}';`).join('\n')}
`;

if (process.argv.includes('--check')) {
  if (readFileSync(outFile, 'utf8').replace(/\r\n/g, '\n') !== out) {
    process.stderr.write('icons.ts güncel değil: node scripts/gen-icons.mjs\n');
    process.exit(1);
  }
  process.exit(0);
}

writeFileSync(outFile, out);
process.stdout.write(`icons.ts: ${names.length} ikon\n`);

if (process.argv.includes('--migrate')) {
  let changed = 0;
  for (const f of files) {
    const s = readFileSync(f, 'utf8');
    const next = s.replace(/from 'lucide-react-native';/g, "from '@/components/ui/icons';");
    if (next !== s) {
      writeFileSync(f, next);
      changed++;
    }
  }
  process.stdout.write(`${changed} dosya taşındı (${relative(root, srcDir)})\n`);
}
