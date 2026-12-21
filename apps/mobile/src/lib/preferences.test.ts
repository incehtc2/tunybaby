import { migratePreferences, usePreferences } from './preferences';

describe('tema tercihi', () => {
  it('varsayılan açık tema', () => {
    expect(usePreferences.getState().theme).toBe('light');
  });

  it('v1 kaydındaki "system" (eski varsayılan) bir kez açık temaya geçer; diğer alanlar korunur', () => {
    expect(migratePreferences({ theme: 'system', listLayout: 'list' }, 1)).toEqual({
      theme: 'light',
      listLayout: 'list',
    });
  });

  it('kullanıcının seçtiği koyu tema korunur', () => {
    expect(migratePreferences({ theme: 'dark' }, 1)).toEqual({ theme: 'dark' });
  });

  it('v2 ve sonrasında "system" seçimi değiştirilmez', () => {
    expect(migratePreferences({ theme: 'system' }, 2)).toEqual({ theme: 'system' });
  });
});
