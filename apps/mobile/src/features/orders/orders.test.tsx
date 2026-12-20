import '@/i18n';
import { render, screen } from '@testing-library/react-native';

const mockRpc = jest.fn();
jest.mock('@/lib/supabase', () => ({ supabase: { rpc: (...a: unknown[]) => mockRpc(...a) } }));

import { Timeline } from '@/components/ui/Timeline';
import { ThemeProvider } from '@/theme/theme';
import { requestReturn, ReturnError } from './api';

beforeEach(() => mockRpc.mockReset());

describe('requestReturn hata eşleme', () => {
  const input = {
    orderId: 'o',
    token: null,
    items: [{ orderItemId: 'i', qty: 1 }],
    reason: 'damaged' as const,
    note: null,
    photoUrls: [],
  };

  it.each([
    'photo_required',
    'window_expired',
    'return_open',
    'not_delivered',
    'invalid_items',
  ] as const)('%s', async (code) => {
    mockRpc.mockResolvedValue({ data: null, error: { message: code } });
    await expect(requestReturn(input)).rejects.toMatchObject({ code });
  });

  it('bilinmeyen hata ham mesajı sızdırmaz', async () => {
    mockRpc.mockResolvedValue({
      data: null,
      error: { message: 'relation "returns" violates ...' },
    });
    const err = await requestReturn(input).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ReturnError);
    expect((err as ReturnError).code).toBe('unknown');
  });

  it('başarı: iade kodu ve tutar', async () => {
    mockRpc.mockResolvedValue({
      data: { return_id: 'r', return_code: 'IADE-ABCD1234', refund: 34990 },
      error: null,
    });
    await expect(requestReturn({ ...input, photoUrls: ['u/1.jpg'] })).resolves.toEqual({
      returnId: 'r',
      returnCode: 'IADE-ABCD1234',
      refund: 34990,
    });
  });
});

describe('Timeline erişilebilirliği', () => {
  it('her adım durumuyla birlikte okunur (renk tek başına bilgi taşımaz)', async () => {
    await render(
      <ThemeProvider>
        <Timeline
          stateLabels={{ done: 'tamamlandı', current: 'şu anki adım', upcoming: 'bekleniyor' }}
          items={[
            { key: 'a', label: 'Hazırlanıyor', state: 'done', time: '20 Ara 14:00' },
            { key: 'b', label: 'Kargoya verildi', state: 'current', time: '20 Ara 14:02' },
            { key: 'c', label: 'Teslim edildi', state: 'upcoming' },
          ]}
        />
      </ThemeProvider>,
    );
    expect(screen.getByLabelText('Kargoya verildi, şu anki adım, 20 Ara 14:02')).toBeTruthy();
    expect(screen.getByLabelText('Teslim edildi, bekleniyor')).toBeTruthy();
  });
});
