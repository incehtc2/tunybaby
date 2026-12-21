import { fireEvent } from '@testing-library/react-native';
import { Slot } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';
import '@/i18n';
import TabsLayout from '@/app/(tabs)/_layout';
import CartTab from '@/app/(tabs)/sepet';
import { useCart } from '@/features/cart/store';
import { ThemeProvider } from '@/theme/theme';

/** Sepet erişimi (karar 2026-12-21): alt menüde "Sepetim" sekmesi. */
const page = (label: string) => () => <Text>{label}</Text>;
const root = () => (
  <ThemeProvider>
    <Slot />
  </ThemeProvider>
);

beforeEach(() => {
  useCart.setState({ lines: [] });
});

describe('alt menü', () => {
  const routes = {
    _layout: root,
    '(tabs)/_layout': TabsLayout,
    '(tabs)/index': page('Mağaza'),
    '(tabs)/categories': page('Kategoriler'),
    '(tabs)/search': page('Arama sayfası'),
    '(tabs)/favorites': page('Favoriler'),
    '(tabs)/sepet': CartTab,
    '(tabs)/account': page('Hesap'),
    cart: page('Sepet sayfası'),
  };

  it('"Ana sayfa" ve "Sepetim" sekmeleri var; "Keşfet" ve "Arama" menüde yok', async () => {
    const screen = await renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByLabelText('Sepetim')).toBeTruthy();
    expect(screen.getByText('Ana sayfa')).toBeTruthy();
    expect(screen.queryByText('Keşfet')).toBeNull();
    expect(screen.queryByLabelText('Arama')).toBeNull();
  });

  it('sepet sekmesi sepet sayfasını açar', async () => {
    const screen = await renderRouter(routes, { initialUrl: '/' });
    fireEvent.press(await screen.findByLabelText('Sepetim'));
    expect(await screen.findByText('Sepet sayfası')).toBeTruthy();
    expect(screen).toHavePathname('/cart');
  });
});
