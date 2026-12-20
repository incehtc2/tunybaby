import '@/i18n';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { ThemeProvider } from '@/theme/theme';
import { Button } from '../Button';
import { PriceTag } from '../PriceTag';
import { SizeChip } from '../SizeChip';
import { Stepper } from '../Stepper';

const renderUi = (ui: ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

describe('SizeChip (spec §5.5, §7)', () => {
  it('ekran okuyucuya beden ve stok durumunu söyler', async () => {
    await renderUi(
      <SizeChip size="3-6m" stock={{ kind: 'low', count: 2 }} selected onPress={jest.fn()} />,
    );
    const chip = screen.getByRole('radio');
    expect(chip.props.accessibilityLabel).toBe('Beden 3–6 ay, son 2 adet');
    expect(chip.props.accessibilityState).toMatchObject({ selected: true });
  });

  it('stokta olmayan beden dokunulabilir (haber ver akışı)', async () => {
    const onPress = jest.fn();
    await renderUi(
      <SizeChip size="6-9m" stock={{ kind: 'out' }} selected={false} onPress={onPress} />,
    );
    await fireEvent.press(screen.getByLabelText('Beden 6–9 ay, stokta yok, gelince haber ver'));
    expect(onPress).toHaveBeenCalledWith('6-9m');
  });
});

describe('Stepper', () => {
  it('sınırlar içinde değişir, sınırda buton devre dışı', async () => {
    const onChange = jest.fn();
    await renderUi(<Stepper value={3} onChange={onChange} max={3} />);
    expect(screen.getByLabelText('Adedi artır').props.accessibilityState).toMatchObject({
      disabled: true,
    });
    await fireEvent.press(screen.getByLabelText('Adedi azalt'));
    expect(onChange).toHaveBeenCalledWith(2);
  });
});

describe('Button', () => {
  it('yükleniyorken basılamaz ve meşgul olarak bildirilir', async () => {
    const onPress = jest.fn();
    await renderUi(<Button label="Siparişi tamamla" loading onPress={onPress} />);
    const btn = screen.getByRole('button', { name: 'Siparişi tamamla' });
    expect(btn.props.accessibilityState).toMatchObject({ busy: true, disabled: true });
    await fireEvent.press(btn);
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('PriceTag', () => {
  it('indirimli fiyatı tek erişilebilir cümle olarak okur', async () => {
    await renderUi(<PriceTag price={74990} compareAt={89990} />);
    const label = screen.getByLabelText(/^İndirimli fiyat/).props.accessibilityLabel as string;
    expect(label.replace(/\s/g, ' ')).toBe('İndirimli fiyat ₺749,90, önceki fiyat ₺899,90');
  });
});
