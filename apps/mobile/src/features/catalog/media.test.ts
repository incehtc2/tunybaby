import type { VariantLite } from '@tuny/domain';
import { isPhotoUrl, photoForColor, pickDefaultColorId } from './media';

const v = (colorId: string, stockQty: number): VariantLite => ({
  id: `${colorId}-${stockQty}`,
  colorId,
  size: '6-9m',
  stockQty,
  isActive: true,
  priceOverrideKurus: null,
});

const colors = [{ id: 'lacivert' }, { id: 'karamel' }];
const photo = (colorId: string | null) => ({
  colorId,
  url: `https://x.supabase.co/storage/v1/object/public/p/${colorId}.webp`,
});

describe('isPhotoUrl', () => {
  it.each([
    ['https://x.supabase.co/a.webp', true],
    ['demo://winter', false],
    ['http://insecure.example/a.jpg', false],
    [null, false],
  ])('%s → %s', (url, expected) => expect(isPhotoUrl(url)).toBe(expected));
});

describe('pickDefaultColorId', () => {
  it('kartta fotoğrafıyla görünen renk detayda da seçili açılır (kapitone mont örneği)', () => {
    expect(
      pickDefaultColorId(colors, [v('lacivert', 5), v('karamel', 3)], [photo('karamel')]),
    ).toBe('karamel');
  });

  it('fotoğraflı renk tükendiyse stoktaki renk seçilir', () => {
    expect(
      pickDefaultColorId(colors, [v('lacivert', 5), v('karamel', 0)], [photo('karamel')]),
    ).toBe('lacivert');
  });

  it('görsel yoksa ya da renksizse stok kuralı (domain defaultColorId)', () => {
    expect(pickDefaultColorId(colors, [v('lacivert', 0), v('karamel', 2)], [])).toBe('karamel');
    expect(pickDefaultColorId(colors, [v('lacivert', 5), v('karamel', 3)], [photo(null)])).toBe(
      'lacivert',
    );
  });

  it('demo:// görseli fotoğraf sayılmaz', () => {
    expect(
      pickDefaultColorId(
        colors,
        [v('lacivert', 5), v('karamel', 3)],
        [{ colorId: 'karamel', url: 'demo://x' }],
      ),
    ).toBe('lacivert');
  });
});

describe('photoForColor', () => {
  const imgs = [
    { colorId: 'a', url: 'https://x/a.webp' },
    { colorId: null, url: 'https://x/genel.webp' },
    { colorId: 'b', url: 'demo://eski' },
  ];
  it('rengin fotoğrafı önce gelir', () => {
    expect(photoForColor(imgs, 'a')).toBe('https://x/a.webp');
  });
  it('rengin fotoğrafı yoksa rengi belirtilmemiş fotoğraf; fotoğraf olmayan adres atlanır', () => {
    expect(photoForColor(imgs, 'b')).toBe('https://x/genel.webp');
  });
  it('hiç fotoğraf yoksa null', () => {
    expect(photoForColor([{ colorId: 'a', url: 'demo://x' }], 'a')).toBeNull();
  });
});
