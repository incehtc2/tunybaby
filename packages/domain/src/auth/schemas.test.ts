import { describe, expect, it } from 'vitest';
import { passwordStrength, signUpSchema, trPhoneSchema } from './schemas';

const valid = {
  fullName: 'Deniz Yılmaz',
  email: ' Deniz@Example.com ',
  password: 'yumusak123',
  kvkkAccepted: true as const,
};

describe('signUpSchema', () => {
  it('geçerli kayıt; e-posta normalize edilir, pazarlama izni varsayılan kapalı', () => {
    const r = signUpSchema.parse(valid);
    expect(r.email).toBe('deniz@example.com');
    expect(r.marketingConsent).toBe(false);
  });

  it('KVKK onayı zorunlu', () => {
    const res = signUpSchema.safeParse({ ...valid, kvkkAccepted: false });
    expect(res.success).toBe(false);
    expect(res.error?.issues[0]?.message).toBe('validation.kvkkRequired');
  });

  it.each([
    ['kisa1', 'validation.passwordMin'],
    ['sadeceharf', 'validation.passwordDigit'],
    ['12345678', 'validation.passwordLetter'],
  ])('zayıf şifre %s → %s', (password, message) => {
    const res = signUpSchema.safeParse({ ...valid, password });
    expect(res.error?.issues.map((i) => i.message)).toContain(message);
  });
});

describe('passwordStrength', () => {
  it('artan güç', () => {
    expect(passwordStrength('abc')).toBe(0);
    expect(passwordStrength('abcdefgh')).toBe(1);
    expect(passwordStrength('Abcdefgh1234!')).toBe(4);
  });
});

describe('trPhoneSchema', () => {
  it.each(['0532 123 45 67', '5321234567', '+90 (532) 123-45-67'])('%s → E.164', (v) => {
    expect(trPhoneSchema.parse(v)).toBe('+905321234567');
  });
  it('sabit hat reddedilir', () => {
    expect(trPhoneSchema.safeParse('0212 123 45 67').success).toBe(false);
  });
});
