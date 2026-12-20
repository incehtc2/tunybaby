// @ts-check
/**
 * Erişilebilirlik denetimi (spec §16.9: "accessibilityLabel, accessibilityRole her etkileşimli
 * bileşende zorunlu"). TypeScript derleyicisiyle tüm .tsx dosyalarını tarar.
 *
 * Kurallar:
 *  - Pressable / TouchableOpacity: accessibilityRole ZORUNLU; accessibilityLabel zorunlu, ancak
 *    içinde yalnızca metin varsa (etiket metinden okunur) muaf.
 *  - TextInput: accessibilityLabel ZORUNLU (placeholder etiket sayılmaz).
 *  - Prop yayılımı ({...rest}) olan sarmalayıcılar çağıranın sorumluluğundadır; yine de role istenir.
 *
 *   node scripts/a11y-audit.mjs   → bulgu varsa listeler ve 1 ile çıkar
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const require = createRequire(join(root, 'package.json'));
/** @type {typeof import('typescript')} */
const ts = require('typescript');

/** @param {string} dir @returns {string[]} */
function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return f === '__tests__' ? [] : walk(p);
    return f.endsWith('.tsx') && !f.endsWith('.test.tsx') ? [p] : [];
  });
}

const PRESSABLES = new Set([
  'Pressable',
  'TouchableOpacity',
  'TouchableHighlight',
  'TouchableWithoutFeedback',
]);
/** @type {{ file: string; line: number; message: string }[]} */
const findings = [];
let checked = 0;

for (const file of walk(join(root, 'src'))) {
  const sf = ts.createSourceFile(
    file,
    readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );

  /** @param {import('typescript').Node} node */
  const visit = (node) => {
    const opening = ts.isJsxElement(node)
      ? node.openingElement
      : ts.isJsxSelfClosingElement(node)
        ? node
        : null;
    if (opening) {
      const tag = opening.tagName.getText(sf);
      const attrs = opening.attributes.properties;
      const has = (/** @type {string} */ name) =>
        attrs.some((a) => ts.isJsxAttribute(a) && a.name.getText(sf) === name);
      const spreads = attrs.some((a) => ts.isJsxSpreadAttribute(a));
      const line = sf.getLineAndCharacterOfPosition(opening.getStart(sf)).line + 1;
      const report = (/** @type {string} */ message) =>
        findings.push({ file: relative(root, file), line, message: `<${tag}> ${message}` });

      if (PRESSABLES.has(tag)) {
        checked++;
        if (!has('accessibilityRole') && !has('role')) report('accessibilityRole eksik');
        // Yalnızca metin çocukları olan basılabilir öğe etiketini metinden alır.
        const textOnly =
          ts.isJsxElement(node) &&
          node.children.every(
            (c) =>
              (ts.isJsxText(c) && c.getText(sf).trim() === '') ||
              (ts.isJsxElement(c) && c.openingElement.tagName.getText(sf) === 'Text'),
          ) &&
          node.children.some((c) => ts.isJsxElement(c));
        if (!has('accessibilityLabel') && !has('aria-label') && !textOnly && !spreads) {
          report('accessibilityLabel eksik (içerik yalnızca metin değil)');
        }
      }
      if (tag === 'TextInput') {
        checked++;
        if (!has('accessibilityLabel') && !has('aria-label') && !spreads)
          report('accessibilityLabel eksik');
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
}

if (findings.length) {
  for (const f of findings) process.stdout.write(`${f.file}:${f.line}  ${f.message}\n`);
  process.stdout.write(`\n${findings.length} bulgu / ${checked} etkileşimli öğe\n`);
  process.exit(1);
}
process.stdout.write(`Erişilebilirlik denetimi: ${checked} etkileşimli öğe, bulgu yok.\n`);
