import { darkColors, lightColors } from '@tuny/tokens';
import type { ConfigContext } from 'expo/config';
import appConfig from '../../app.config';

describe('app.config', () => {
  const resolved = appConfig({ config: {} } as ConfigContext);

  it('yerel açılış/ikon zemini token rengiyle aynı (marka değişince birlikte güncellenir)', () => {
    const splash = resolved.plugins?.find(
      (p) => Array.isArray(p) && p[0] === 'expo-splash-screen',
    ) as [string, { backgroundColor: string; dark: { backgroundColor: string } }] | undefined;
    expect(splash?.[1].backgroundColor).toBe(lightColors.background);
    expect(splash?.[1].dark.backgroundColor).toBe(darkColors.background);
    expect(resolved.android?.adaptiveIcon?.backgroundColor).toBe(lightColors.background);
  });

  it('EAS proje kimliği koda gömülmez; yalnızca ortamdan gelir', () => {
    expect(JSON.stringify(resolved)).not.toMatch(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/,
    );
  });
});
