import { z } from 'zod';
import { describe, expect, it } from 'vitest';
import { tr } from '@/i18n/tr';
import { failure, formObject, invalid } from './actions';

describe('failure', () => {
  it('veritabanı hata kodunu Türkçe mesaja çevirir', () => {
    expect(failure({ message: 'order_not_shippable' }).message).toBe(tr.errors.order_not_shippable);
  });
  it('benzersizlik ihlalini ayrı bildirir', () => {
    expect(failure({ message: 'duplicate key value', code: '23505' }).message).toBe(
      tr.errors.duplicate,
    );
  });
  it('ham iç hata metnini göstermez', () => {
    const m = failure({ message: 'relation "x" does not exist' }).message;
    expect(m).toBe(tr.errors.generic);
  });
  it('RLS reddini yetki hatası olarak gösterir', () => {
    expect(
      failure({ message: 'new row violates row-level security policy for table "coupons"' })
        .message,
    ).toBe(tr.errors.forbidden);
  });
});

describe('invalid', () => {
  it('zod hatalarını alan bazında Türkçe mesaja çevirir', () => {
    const r = z.object({ price: z.string().min(1, 'validation.price') }).safeParse({ price: '' });
    expect(r.success).toBe(false);
    if (!r.success) expect(invalid(r.error).fieldErrors).toEqual({ price: tr.validation.price });
  });
});

describe('formObject', () => {
  it('çoklu değerleri diziye çevirir, React iç alanlarını ($ACTION_...) atlar', () => {
    const fd = new FormData();
    fd.append('care_codes', 'wash_30');
    fd.append('care_codes', 'no_bleach');
    fd.append('name', 'Body');
    fd.append('$ACTION_ID_abc', '');
    expect(formObject(fd)).toEqual({ care_codes: ['wash_30', 'no_bleach'], name: 'Body' });
  });
});
