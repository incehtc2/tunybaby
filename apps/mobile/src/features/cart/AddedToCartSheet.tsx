import { formatMoney } from '@tuny/domain';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { ImagePlaceholder } from '@/components/product/ImagePlaceholder';
import { BottomSheet, Button, Text } from '@/components/ui';
import { isPhotoUrl } from '@/features/catalog/media';
import { useTheme } from '@/theme/theme';
import { useCartCount } from './store';

export interface AddedItem {
  name: string;
  colorName: string;
  sizeLabel: string;
  unitPriceKurus: number;
  imageUrl: string | null;
}

/**
 * Sepete ekleme onayı: eklenen ürün ve iki seçenek, "Sepete git" / "Alışverişe devam et".
 * Erişilebilirlik ve kapatma davranışı BottomSheet'ten gelir (Android geri tuşu, arka plana dokunma).
 */
export function AddedToCartSheet({
  item,
  onClose,
}: {
  item: AddedItem | null;
  onClose: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const count = useCartCount();

  return (
    <BottomSheet
      visible={item !== null}
      onClose={onClose}
      title={t('cart.addedTitle')}
      scroll={false}
      footer={
        <View style={{ gap: theme.space[3] }}>
          <Button
            label={t('cart.goToCart')}
            fullWidth
            size="lg"
            onPress={() => {
              onClose();
              router.push('/cart');
            }}
          />
          <Button
            label={t('cart.continueShopping')}
            variant="secondary"
            fullWidth
            onPress={onClose}
          />
        </View>
      }
    >
      {item ? (
        <View style={{ flexDirection: 'row', gap: theme.space[4], alignItems: 'center' }}>
          <View
            style={{
              width: theme.space[16] + theme.space[4],
              aspectRatio: theme.layout.productImageAspect,
              borderRadius: theme.radius.sm,
              overflow: 'hidden',
              backgroundColor: theme.colors.imageBackdrop,
            }}
          >
            {isPhotoUrl(item.imageUrl) ? (
              // Ürün adı yanında okunur; küçük görsel dekoratiftir.
              <Image
                source={{ uri: item.imageUrl }}
                contentFit="cover"
                cachePolicy="memory-disk"
                accessibilityIgnoresInvertColors
                style={{ flex: 1 }}
              />
            ) : (
              <ImagePlaceholder compact />
            )}
          </View>
          <View style={{ flex: 1, gap: theme.space[1] }}>
            <Text variant="bodyStrong" numberOfLines={2}>
              {item.name}
            </Text>
            <Text variant="caption" color="textSecondary">
              {t('cart.lineMeta', { color: item.colorName, size: item.sizeLabel })}
            </Text>
            <Text variant="bodyStrong">{formatMoney(item.unitPriceKurus)}</Text>
            <Text variant="caption" color="textSecondary" accessibilityLiveRegion="polite">
              {t('cart.cartTotal', { count })}
            </Text>
          </View>
        </View>
      ) : null}
    </BottomSheet>
  );
}
