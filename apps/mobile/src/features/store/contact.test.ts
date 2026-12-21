import { mailHref, phoneHref } from './contact';

describe('iletişim bağlantıları', () => {
  it('Türkiye numarasını uluslararası biçime çevirir', () => {
    expect(phoneHref('0850 000 00 00')).toBe('tel:+908500000000');
    expect(phoneHref('+90 532 123 45 67')).toBe('tel:+905321234567');
  });
  it('e-posta bağlantısı', () => {
    expect(mailHref('destek@tunybaby.example')).toBe('mailto:destek@tunybaby.example');
  });
});
