import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import '@/i18n';
import { StoreFooter } from '@/features/store/StoreFooter';
import { ThemeProvider } from '@/theme/theme';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('expo-linking', () => ({ openURL: jest.fn(() => Promise.resolve()) }));

/**
 * Mağaza alt bilgisi (spec §13). Kontroller tek çizim üzerinde yapılır (art arda çizimler bu test
 * ortamında birbirini etkiliyor; kapsam aynıdır).
 */
it('alt bilgi: müşteri hizmetleri, yardım ve yasal bağlantılar, ticaret bilgileri', async () => {
  await render(
    <ThemeProvider>
      <StoreFooter />
    </ThemeProvider>,
  );

  // Müşteri hizmetleri: telefon ve e-posta doğru bağlantıyı açar
  fireEvent.press(screen.getByRole('link', { name: /Bizi ara/ }));
  expect(Linking.openURL).toHaveBeenCalledWith('tel:+908500000000');
  fireEvent.press(screen.getByRole('link', { name: /E-posta gönder/ }));
  expect(Linking.openURL).toHaveBeenCalledWith('mailto:destek@tunybaby.example');

  // Yardım, sipariş sorgulama ve yasal metinler
  fireEvent.press(screen.getByRole('link', { name: 'Yardım ve sık sorulan sorular' }));
  expect(router.push).toHaveBeenCalledWith('/help');
  fireEvent.press(screen.getByRole('link', { name: 'Sipariş sorgula' }));
  expect(router.push).toHaveBeenCalledWith('/orders/lookup');
  fireEvent.press(screen.getByRole('link', { name: 'İade ve değişim' }));
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/legal/[doc]',
    params: { doc: 'returns' },
  });
  fireEvent.press(screen.getByRole('link', { name: 'Gizlilik politikası' }));
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/legal/[doc]',
    params: { doc: 'privacy' },
  });

  // Ticaret bilgileri ve demo uyarısı
  expect(screen.getByText(/MERSİS/)).toBeTruthy();
  expect(screen.getByText(/örnektir/)).toBeTruthy();
});
