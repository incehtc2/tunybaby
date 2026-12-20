import { describe, expect, it } from 'vitest';
import {
  buildTimeline,
  orderBadge,
  refundAmount,
  returnEligibility,
  returnRequestSchema,
  reviewSchema,
  SHIPMENT_STEPS,
} from './orders';

describe('zaman çizelgesi', () => {
  it('gerçekleşen son adım current, öncekiler done', () => {
    const tl = buildTimeline(SHIPMENT_STEPS, [
      { status: 'preparing', at: '2026-12-20T10:00:00Z' },
      { status: 'shipped', at: '2026-12-20T10:02:00Z' },
    ]);
    expect(tl.map((s) => s.state)).toEqual(['done', 'current', 'upcoming', 'upcoming']);
    expect(tl[1]!.at).toBe('2026-12-20T10:02:00Z');
  });

  it('son adım gerçekleştiyse hepsi done', () => {
    const tl = buildTimeline(
      SHIPMENT_STEPS,
      SHIPMENT_STEPS.map((status) => ({ status, at: 'x' })),
    );
    expect(tl.every((s) => s.state === 'done')).toBe(true);
  });

  it('olay yoksa hepsi upcoming', () => {
    expect(buildTimeline(SHIPMENT_STEPS, []).every((s) => s.state === 'upcoming')).toBe(true);
  });
});

describe('iade uygunluğu (spec §5.10)', () => {
  const now = new Date('2026-12-20T12:00:00Z');
  const base = { status: 'delivered' as const, hasOpenReturn: false, returnableQty: 2, now };

  it('teslimden 14 gün içinde uygun, kalan gün', () => {
    expect(returnEligibility({ ...base, deliveredAt: '2026-12-10T12:00:00Z' })).toEqual({
      eligible: true,
      daysLeft: 4,
    });
  });
  it('süre dolmuşsa neden açıklanır', () => {
    expect(returnEligibility({ ...base, deliveredAt: '2026-12-01T12:00:00Z' })).toEqual({
      eligible: false,
      reason: 'window_expired',
    });
  });
  it('teslim edilmemiş, açık iade, tümü iade edilmiş', () => {
    expect(returnEligibility({ ...base, status: 'shipped', deliveredAt: null })).toMatchObject({
      reason: 'not_delivered',
    });
    expect(
      returnEligibility({ ...base, deliveredAt: '2026-12-19T00:00:00Z', hasOpenReturn: true }),
    ).toMatchObject({
      reason: 'return_open',
    });
    expect(
      returnEligibility({ ...base, deliveredAt: '2026-12-19T00:00:00Z', returnableQty: 0 }),
    ).toMatchObject({
      reason: 'already_returned',
    });
  });
  it('iade tutarı', () => {
    expect(
      refundAmount([
        { unitPriceKurus: 34_990, qty: 2 },
        { unitPriceKurus: 14_990, qty: 1 },
      ]),
    ).toBe(84_970);
  });
});

describe('şemalar', () => {
  it('hasarlı üründe fotoğraf zorunlu', () => {
    const base = {
      items: [{ orderItemId: 'i', qty: 1 }],
      reason: 'damaged' as const,
      photoUrls: [],
    };
    expect(returnRequestSchema.safeParse(base).success).toBe(false);
    expect(returnRequestSchema.safeParse({ ...base, photoUrls: ['u'] }).success).toBe(true);
    expect(returnRequestSchema.safeParse({ ...base, reason: 'size_mismatch' }).success).toBe(true);
  });
  it('değerlendirme metni en az 10 karakter', () => {
    const r = reviewSchema.safeParse({
      rating: 5,
      body: 'kısa',
      fit: 'true_to_size',
      childHeightCm: null,
      childWeightKg: null,
    });
    expect(r.error?.issues[0]?.message).toBe('validation.reviewBodyMin');
  });
  it('rozet eşleme', () => {
    expect(orderBadge('return_in_progress')).toBe('returnInProgress');
  });
});
