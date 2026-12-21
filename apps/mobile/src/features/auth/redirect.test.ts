import { safeRedirect } from './redirect';

describe('safeRedirect', () => {
  it('uygulama içi yolları kabul eder', () => {
    expect(safeRedirect('/checkout')).toBe('/checkout');
    expect(safeRedirect('/product/organik-pamuk-body')).toBe('/product/organik-pamuk-body');
    expect(safeRedirect(['/notifications'])).toBe('/notifications');
  });
  it('dış adresleri, şemaları ve protokolsüz adresleri reddeder', () => {
    for (const bad of [
      'https://evil.test',
      '//evil.test',
      'javascript:alert(1)',
      'checkout',
      '/a?x=1',
      '/a b',
    ]) {
      expect(safeRedirect(bad)).toBeNull();
    }
  });
  it('giriş ekranlarına geri dönüşü reddeder (döngü olmasın)', () => {
    expect(safeRedirect('/sign-in')).toBeNull();
    expect(safeRedirect('/sign-up')).toBeNull();
  });
  it('boş ve tip dışı değerler', () => {
    expect(safeRedirect(undefined)).toBeNull();
    expect(safeRedirect(42)).toBeNull();
    expect(safeRedirect('/' + 'a'.repeat(250))).toBeNull();
  });
});
