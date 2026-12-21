import { Platform, useWindowDimensions } from 'react-native';

/**
 * Web önizlemesinde uygulama telefon genişliğinde, ortalanmış bir sütunda gösterilir (masaüstü tarayıcıda
 * mobil tasarım yayılmasın). Genişliğe bağlı hesaplar pencere yerine bu genişliği kullanır.
 * Telefonda pencere genişliğinin aynısıdır.
 */
export const WEB_APP_MAX_WIDTH = 480;

export function useAppWidth(): number {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' ? Math.min(width, WEB_APP_MAX_WIDTH) : width;
}
