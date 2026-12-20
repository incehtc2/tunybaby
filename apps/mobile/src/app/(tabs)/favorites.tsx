import { Heart } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Screen, StateView } from '@/components/ui';

/** Favoriler. Boş durum hazır; liste Faz 2'de (spec §5.6). */
export default function FavoritesScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <StateView
        kind="empty"
        icon={Heart}
        title={t('placeholder.favoritesTitle')}
        body={t('placeholder.favoritesBody')}
      />
    </Screen>
  );
}
