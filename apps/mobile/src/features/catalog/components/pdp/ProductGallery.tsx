import { X } from '@/components/ui/icons';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Modal,
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProductImage } from '@/components/product/ProductImage';
import { IconButton, PagerDots } from '@/components/ui';
import { useTheme } from '@/theme/theme';
import type { ProductColor, ProductImage as Img } from '../../product-api';
import type { ArtKind } from '../../types';

interface Slide {
  key: string;
  url: string | null;
  blurhash: string | null;
  alt: string;
}

/**
 * Galeri (spec §5.5): tam genişlik, yatay kaydırma, sayfa göstergesi; dokununca tam ekran,
 * iOS'ta iki parmakla yakınlaştırma. Renk değişince o rengin görsellerine geçer.
 * TODO(spec): Android'de ScrollView yakınlaştırma desteklemez; react-native-gesture-handler ile
 * yakınlaştırma Faz 6 performans/erişilebilirlik turunda eklenecek. Ürün videosu: veri modelinde yok.
 */
export function ProductGallery({
  name,
  images,
  color,
  artKind,
}: {
  name: string;
  images: Img[];
  color: ProductColor | undefined;
  artKind: ArtKind;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);

  const slides = useMemo<Slide[]>(() => {
    const forColor = images.filter((i) => i.colorId === color?.id);
    const list = forColor.length ? forColor : images.filter((i) => i.colorId === null);
    if (list.length)
      return list.map((i) => ({ key: i.id, url: i.url, blurhash: i.blurhash, alt: i.alt }));
    // Görsel yoksa ürün çizimi (spec §1.2)
    return [
      {
        key: 'art',
        url: null,
        blurhash: null,
        alt: [name, color?.name].filter(Boolean).join(', '),
      },
    ];
  }, [images, color, name]);

  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    setIndex(Math.round(e.nativeEvent.contentOffset.x / width));

  const renderSlides = (zoomable: boolean) =>
    slides.map((s, i) => (
      <ScrollView
        key={s.key}
        style={{ width }}
        maximumZoomScale={zoomable ? 3 : 1}
        minimumZoomScale={1}
        centerContent
        scrollEnabled={zoomable}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityRole={zoomable ? 'image' : 'imagebutton'}
          accessibilityLabel={t('product.galleryImage', {
            name,
            color: color?.name ?? '',
            index: i + 1,
            total: slides.length,
          })}
          accessibilityHint={zoomable ? undefined : t('product.galleryOpen')}
          onPress={zoomable ? undefined : () => setFullscreen(true)}
        >
          <ProductImage
            url={s.url}
            blurhash={s.blurhash}
            alt={s.alt}
            artKind={artKind}
            artColor={color?.hex ?? ''}
          />
        </Pressable>
      </ScrollView>
    ));

  return (
    <View style={{ gap: theme.space[3] }}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onEnd}
      >
        {renderSlides(false)}
      </ScrollView>
      <PagerDots count={slides.length} index={index} />

      <Modal visible={fullscreen} animationType="fade" onRequestClose={() => setFullscreen(false)}>
        <View
          style={{ flex: 1, backgroundColor: theme.colors.imageBackdrop, justifyContent: 'center' }}
        >
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            contentOffset={{ x: index * width, y: 0 }}
          >
            {renderSlides(true)}
          </ScrollView>
          <View
            style={{
              position: 'absolute',
              top: insets.top + theme.space[2],
              right: theme.space[2],
            }}
          >
            <IconButton
              icon={X}
              label={t('product.galleryClose')}
              surface="raised"
              onPress={() => setFullscreen(false)}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}
