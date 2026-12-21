import { Slot } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';
import '@/i18n';
import AuthLayout from '@/app/(auth)/_layout';
import TabsLayout from '@/app/(tabs)/_layout';
import { useSession } from '@/features/auth/session';
import { ThemeProvider } from '@/theme/theme';

/**
 * Giriş kuralı (karar: 2026-12-21): mağaza girişsiz gezilir; giriş yalnızca ödemede zorunlu.
 * Gerçek sekme ve giriş düzenleri, sahte basit ekranlarla birlikte yönlendirilir.
 */
const page = (label: string) => () => <Text>{label}</Text>;
const routes = {
  _layout: () => (
    <ThemeProvider>
      <Slot />
    </ThemeProvider>
  ),
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': page('Mağaza ana sayfası'),
  '(auth)/_layout': AuthLayout,
  '(auth)/sign-in': page('Giriş ekranı'),
  checkout: page('Ödeme adımı'),
};

const signedOut = () => useSession.setState({ status: 'signedOut', session: null });
const signedIn = () =>
  useSession.setState({
    status: 'signedIn',
    session: { user: { id: 'u1', email: 'a@demo.test' } } as never,
  });

describe('giriş kuralı', () => {
  it('giriş yapmamış kullanıcı uygulamayı mağaza ana sayfasında açar (giriş ekranı yok)', async () => {
    signedOut();
    const screen = await renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByText('Mağaza ana sayfası')).toBeTruthy();
    expect(screen.queryByText('Giriş ekranı')).toBeNull();
  });

  it('giriş yapmamış kullanıcı giriş ekranında kalır', async () => {
    signedOut();
    const screen = await renderRouter(routes, { initialUrl: '/sign-in?redirect=/checkout' });
    expect(await screen.findByText('Giriş ekranı')).toBeTruthy();
  });

  it('giriş yapan kullanıcı ödeme adımına döner', async () => {
    signedIn();
    const screen = await renderRouter(routes, { initialUrl: '/sign-in?redirect=/checkout' });
    expect(await screen.findByText('Ödeme adımı')).toBeTruthy();
  });

  it('dış adrese dönüş isteği ana sayfaya düşer', async () => {
    signedIn();
    const screen = await renderRouter(routes, {
      initialUrl: '/sign-in?redirect=https://evil.test',
    });
    expect(await screen.findByText('Mağaza ana sayfası')).toBeTruthy();
  });
});
