import { describe, expect, it } from 'vitest';
import { formatDay, fromLocalInput, kurusToInput, toLocalInput } from './format';

describe('form dönüşümleri', () => {
  it('kuruşu Türkçe ondalıklı forma çevirir', () => {
    expect(kurusToInput(34990)).toBe('349,90');
    expect(kurusToInput(null)).toBe('');
  });
  it('datetime-local değeri İstanbul saatiyle gidip gelir', () => {
    const iso = '2026-12-20T21:30:00.000Z'; // İstanbul 21 Aralık 00:30
    const local = toLocalInput(iso);
    expect(local).toBe('2026-12-21T00:30');
    expect(new Date(fromLocalInput(local)).toISOString()).toBe(iso);
  });
  it('boş tarih boş kalır', () => {
    expect(toLocalInput(null)).toBe('');
    expect(fromLocalInput('')).toBe('');
  });
  it('takvim gününü kaydırmadan biçimler', () => {
    expect(formatDay('2026-12-21')).toMatch(/21/);
  });
});
