import '@/i18n';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { RangeSlider } from '@/components/ui/RangeSlider';
import { parseCards } from '@/features/catalog/types';
import { ThemeProvider } from '@/theme/theme';
import { ProductCard } from '../ProductCard';

const renderUi = (ui: ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

const base = {
  id: 'p1',
  slug: 'kapusonlu-tulum',
  name: 'Kapüşonlu tulum',
  brand: 'Tuny Baby',
  category_slug: 'unisex-bebek-tulum',
  art_kind: 'tulum',
  price_kurus: 74990,
  compare_at_kurus: 89990,
  discount_percent: 16,
  created_at: '2020-01-01T00:00:00Z',
  image_url: null,
  image_alt: null,
  blurhash: null,
  colors: [
    { id: 'c1', name: 'Krem', hex: '#EFE6D8' },
    { id: 'c2', name: 'Gri melanj', hex: '#C9C6C1' },
  ],
  color_count: 2,
  sizes: ['6-9m'],
  sizes_in_stock: ['6-9m'],
  total_stock: 2,
  rating_avg: 4.6,
  rating_count: 5,
  is_demo: true,
};

describe('ProductCard (spec §5.3)', () => {
  it('ekran okuyucuya ad, rozetler ve renk sayısını tek cümlede söyler', async () => {
    const [card] = parseCards([base]);
    await renderUi(
      <ProductCard
        card={card!}
        isFavorite={false}
        onToggleFavorite={jest.fn()}
        onPress={jest.fn()}
      />,
    );
    expect(screen.getByRole('link').props.accessibilityLabel).toBe(
      'Kapüşonlu tulum, %16 indirim, Son 2 adet, 2 renk seçeneği',
    );
  });

  it('tükenen ürün yalnızca Tükendi rozeti taşır', async () => {
    const [card] = parseCards([{ ...base, total_stock: 0 }]);
    await renderUi(
      <ProductCard
        card={card!}
        isFavorite={false}
        onToggleFavorite={jest.fn()}
        onPress={jest.fn()}
      />,
    );
    expect(screen.getByRole('link').props.accessibilityLabel).toBe(
      'Kapüşonlu tulum, Tükendi, 2 renk seçeneği',
    );
  });

  it('favori düğmesi durumu bildirir ve ürün kimliğiyle çağırır', async () => {
    const [card] = parseCards([base]);
    const onFav = jest.fn();
    const onPress = jest.fn();
    await renderUi(
      <ProductCard card={card!} isFavorite onToggleFavorite={onFav} onPress={onPress} />,
    );
    const fav = screen.getByLabelText('Favorilerden çıkar');
    expect(fav.props.accessibilityState).toMatchObject({ selected: true });
    await fireEvent.press(fav);
    expect(onFav).toHaveBeenCalledWith('p1');
    await fireEvent.press(screen.getByRole('link'));
    expect(onPress).toHaveBeenCalledWith('kapusonlu-tulum');
  });
});

describe('RangeSlider erişilebilirliği', () => {
  it('tutamaçlar ayarlanabilir; artır/azalt adım kadar değişir, birbirini geçmez', async () => {
    const onChange = jest.fn();
    await renderUi(
      <RangeSlider
        min={0}
        max={100}
        step={10}
        low={40}
        high={50}
        onChange={onChange}
        lowLabel="En düşük fiyat"
        highLabel="En yüksek fiyat"
        formatValue={(v) => `${v} TL`}
        testID="slider"
      />,
    );
    // Yerleşim ölçülmeden tutamaçlar çizilmez; layout olayı tetiklenir.
    await fireEvent(screen.getByTestId('slider'), 'layout', {
      nativeEvent: { layout: { width: 300, height: 48, x: 0, y: 0 } },
    });
    const low = screen.getByLabelText('En düşük fiyat');
    expect(low.props.accessibilityRole).toBe('adjustable');
    expect(low.props.accessibilityValue).toMatchObject({ now: 40, text: '40 TL' });
    await fireEvent(low, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    expect(onChange).toHaveBeenLastCalledWith(30, 50);
    await fireEvent(low, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    expect(onChange).toHaveBeenLastCalledWith(40, 50); // high - step sınırı
  });
});
