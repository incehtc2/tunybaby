import { darkColors, lightColors } from '@tuny/tokens';
import { describe, expect, it } from 'vitest';
import { themeCss } from './theme';

describe('themeCss', () => {
  it('her token için açık ve koyu CSS değişkeni üretir', () => {
    expect(themeCss).toContain(`--tb-primary-strong:${lightColors.primaryStrong};`);
    expect(themeCss).toContain(`--tb-surface-raised:${darkColors.surfaceRaised};`);
    const count = Object.keys(lightColors).length;
    expect(themeCss.match(/--tb-/g)).toHaveLength(count * 2);
  });

  it('globals.css yalnızca var olan değişkenlere bağlanır', async () => {
    const { readFileSync } = await import('node:fs');
    const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
    const used = [...css.matchAll(/var\((--tb-[a-z-]+)\)/g)].map((m) => m[1]);
    for (const v of used) expect(themeCss).toContain(`${v}:`);
  });
});
