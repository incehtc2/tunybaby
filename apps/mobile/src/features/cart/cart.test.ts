import type { CartLine } from '@tuny/domain';

const mockRpc = jest.fn();
jest.mock('@/lib/supabase', () => ({ supabase: { rpc: (...a: unknown[]) => mockRpc(...a) } }));

import { placeOrder, PlaceOrderError, simulatePayment, type PlaceOrderInput } from './api';
import { useCart } from './store';

const line: CartLine = {
  variantId: 'v1',
  productId: 'p1',
  slug: 'organik-pamuk-body',
  name: 'Organik pamuk body',
  colorName: 'Krem',
  colorHex: '#EFE6D8',
  size: '3-6m',
  artKind: 'body',
  unitPriceKurus: 34_990,
  qty: 1,
};

beforeEach(() => {
  useCart.setState({ lines: [], couponCode: null, pendingOrder: null, bump: 0 });
  mockRpc.mockReset();
});

describe('sepet deposu', () => {
  it('stok sınırına kadar ekler ve rozet sayacını artırır', () => {
    const { add } = useCart.getState();
    expect(add(line, 2)).toBe(1);
    expect(add(line, 2)).toBe(2);
    expect(add(line, 2)).toBe(2); // stok sınırı
    expect(useCart.getState().bump).toBe(3);
  });

  it('fiyat onayı yalnızca verilen satırları günceller', () => {
    useCart.setState({ lines: [line, { ...line, variantId: 'v2' }] });
    useCart.getState().acceptPrices({ v2: 39_990 });
    expect(useCart.getState().lines.map((l) => l.unitPriceKurus)).toEqual([34_990, 39_990]);
  });

  it('sipariş sonrası sepet, kupon ve bekleyen sipariş temizlenir', () => {
    useCart.setState({
      lines: [line],
      couponCode: 'X',
      pendingOrder: {
        orderId: 'o',
        orderNo: 'TB1',
        accessToken: null,
        grandTotal: 1,
        installments: 1,
      },
    });
    useCart.getState().clearAfterOrder();
    expect(useCart.getState()).toMatchObject({ lines: [], couponCode: null, pendingOrder: null });
  });
});

describe('placeOrder hata eşleme', () => {
  const input: PlaceOrderInput = {
    lines: [line],
    address: {
      title: 'Ev',
      fullName: 'Deniz Demo',
      phone: '+905321234567',
      city: 'İstanbul',
      district: 'Kadıköy',
      addressLine: 'Demo Sokak No: 1',
    },
    idempotencyKey: 'k',
    expectedTotal: 39_890,
    acceptTerms: true,
    guestEmail: 'm@demo.test',
    coupon: null,
    installments: 1,
    isGift: false,
    giftNote: null,
  };

  it('sunucuya fiyat gönderilmez, yalnızca varyant ve adet', async () => {
    mockRpc.mockResolvedValue({
      data: {
        order_id: 'o',
        order_no: 'TB1',
        access_token: 't',
        grand_total: 39_890,
        replayed: false,
      },
      error: null,
    });
    await placeOrder(input);
    const [, args] = mockRpc.mock.calls[0] as [string, Record<string, unknown>];
    expect(args.p_items).toEqual([{ variant_id: 'v1', qty: 1 }]);
    expect(JSON.stringify(args)).not.toContain('34990');
  });

  it('price_changed: sunucunun yeni toplamı taşınır (spec §17)', async () => {
    mockRpc.mockResolvedValue({
      data: null,
      error: { message: 'price_changed', details: '44890' },
    });
    await expect(placeOrder(input)).rejects.toMatchObject({
      code: 'price_changed',
      serverTotal: 44_890,
    });
  });

  it('kupon hatası ve bilinmeyen hata', async () => {
    mockRpc.mockResolvedValue({ data: null, error: { message: 'coupon_invalid:expired' } });
    await expect(placeOrder(input)).rejects.toMatchObject({ code: 'coupon_invalid' });
    mockRpc.mockResolvedValue({ data: null, error: { message: 'relation does not exist' } });
    await expect(placeOrder(input)).rejects.toBeInstanceOf(PlaceOrderError);
    await expect(placeOrder(input)).rejects.toMatchObject({ code: 'unknown' });
  });
});

describe('simulatePayment', () => {
  it('başarı ve başarısızlık nedenleri', async () => {
    mockRpc.mockResolvedValueOnce({
      data: { status: 'paid', reason: null, order_no: 'TB1' },
      error: null,
    });
    expect(await simulatePayment('o', '5528790000000008', null, 1)).toEqual({
      status: 'paid',
      orderNo: 'TB1',
    });
    mockRpc.mockResolvedValueOnce({
      data: { status: 'failed', reason: 'out_of_stock', order_no: 'TB1' },
      error: null,
    });
    expect(await simulatePayment('o', '5528790000000008', null, 1)).toEqual({
      status: 'failed',
      reason: 'out_of_stock',
    });
    mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'not_test_card' } });
    expect(await simulatePayment('o', '4242424242424242', null, 1)).toEqual({
      status: 'failed',
      reason: 'not_test_card',
    });
  });
});
