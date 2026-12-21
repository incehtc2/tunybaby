import { migratePreferences, usePreferences } from './preferences';

describe('tema tercihi', () => {
  it('varsayılan açık tema', () => {
    expect(usePreferences.getState().theme).toBe('light');
  });

  it('v3 öncesi kayıtlarda tema bir kez açığa sıfırlanır; diğer alanlar korunur', () => {
    for (const theme of ['system', 'dark', undefined] as const) {
      expect(migratePreferences({ theme, listLayout: 'list' }, 2)).toEqual({
        theme: 'light',
        listLayout: 'list',
      });
    }
    expect(migratePreferences({ theme: 'system' }, 1).theme).toBe('light');
  });

  it('v3 ve sonrasında kullanıcının seçimi korunur', () => {
    expect(migratePreferences({ theme: 'dark' }, 3)).toEqual({ theme: 'dark' });
    expect(migratePreferences({ theme: 'system' }, 3)).toEqual({ theme: 'system' });
  });
});
