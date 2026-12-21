import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import '@/i18n';
import { BrandLogo } from '@/components/BrandLogo';
import { HERO_TARGET, HomeHero } from '@/features/catalog/components/HomeHero';
import { ThemeProvider } from '@/theme/theme';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

describe('ana sayfa karşılama alanı', () => {
  it('fotoğraf, başlık ve koleksiyona giden düğme; fotoğrafın erişilebilir adı var', async () => {
    await render(
      <ThemeProvider>
        <HomeHero />
      </ThemeProvider>,
    );
    expect(screen.getByLabelText(/iki çocuk/)).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Yumuşak dokular, sakin günler' })).toBeTruthy();
    fireEvent.press(screen.getByText('Koleksiyonu keşfet'));
    expect(router.push).toHaveBeenCalledWith(HERO_TARGET);
  });
});

describe('logo', () => {
  it('ekran okuyucuya marka adını söyler; başlıkta başlık rolü taşır', async () => {
    await render(
      <ThemeProvider>
        <BrandLogo header />
      </ThemeProvider>,
    );
    expect(screen.getByRole('header', { name: 'Tuny Baby' })).toBeTruthy();
  });
});
