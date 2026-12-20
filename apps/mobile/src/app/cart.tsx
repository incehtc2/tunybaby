import { Stack } from 'expo-router';
import { ShoppingBag } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Screen, StateView } from '@/components/ui';

/** Sepet. Faz 3'te (spec §5.7). Ana sayfadaki sepet ikonunun hedefi şimdiden var. */
export default function CartScreen() {
  const { t } = useTranslation();
  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title: t('home.cart') }} />
      <StateView
        kind="empty"
        icon={ShoppingBag}
        title={t('cartPlaceholder.title')}
        body={t('common.comingInPhase', { phase: 'Faz 3' })}
      />
    </Screen>
  );
}
