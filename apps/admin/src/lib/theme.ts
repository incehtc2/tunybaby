import { darkColors, lightColors, type ColorTokens } from '@tuny/tokens';

/**
 * Mobil uygulamayla aynı renk token'ları (packages/tokens) CSS değişkeni olarak üretilir.
 * Panel ham hex kullanmaz; Tailwind sınıfları bu değişkenlere bağlıdır (globals.css).
 */
const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
const vars = (c: ColorTokens) =>
  Object.entries(c)
    .map(([k, v]) => `--tb-${kebab(k)}:${v};`)
    .join('');

export const themeCss = `
:root{${vars(lightColors)}color-scheme:light;}
@media (prefers-color-scheme: dark){:root{${vars(darkColors)}color-scheme:dark;}}
`;
