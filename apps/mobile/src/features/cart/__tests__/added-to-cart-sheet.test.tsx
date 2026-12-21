import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import '@/i18n';
import { AddedToCartSheet, type AddedItem } from '@/features/cart/AddedToCartSheet';
import { useCart } from '@/features/cart/store';
import { ThemeProvider } from '@/theme/theme';

/** Sepete ekleme onayı (karar 2026-12-21): "Sepete git" / "Alışverişe devam et". */
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const ITEM: AddedItem = {
  name: 'Müslin tulum',
  colorName: 'Krem',
  sizeLabel: '3–6 ay',
  unitPriceKurus: 54990,
  imageUrl: 'https://example.test/muslin-tulum.webp',
};

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const renderSheet = async (item: AddedItem | null, onClose = jest.fn()) => {
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider>
        <AddedToCartSheet item={item} onClose={onClose} />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
  return onClose;
};

beforeEach(() => {
  jest.mocked(router.push).mockClear();
  useCart.setState({ lines: [] });
});

describe('sepete ekleme onayı', () => {
  it('eklenen ürünü, fiyatı ve iki seçeneği gösterir', async () => {
    await renderSheet(ITEM);
    expect(screen.getByText('Sepete eklendi')).toBeTruthy();
    expect(screen.getByText('Müslin tulum')).toBeTruthy();
    expect(screen.getByText('Krem · 3–6 ay')).toBeTruthy();
    expect(screen.getByText(/549,90/)).toBeTruthy();
    expect(screen.getByText('Sepete git')).toBeTruthy();
    expect(screen.getByText('Alışverişe devam et')).toBeTruthy();
  });

  it('"Sepete git" pencereyi kapatır ve sepete götürür', async () => {
    const onClose = await renderSheet(ITEM);
    fireEvent.press(screen.getByText('Sepete git'));
    expect(onClose).toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith('/cart');
  });

  it('"Alışverişe devam et" yalnızca pencereyi kapatır, sayfadan ayrılmaz', async () => {
    const onClose = await renderSheet(ITEM);
    fireEvent.press(screen.getByText('Alışverişe devam et'));
    expect(onClose).toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });

  it('ürün yokken pencere kapalıdır', async () => {
    await renderSheet(null);
    expect(screen.queryByText('Sepete eklendi')).toBeNull();
  });
});
