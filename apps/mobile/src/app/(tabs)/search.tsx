import { Search } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Screen, StateView } from '@/components/ui';

/** Arama. İçerik Faz 2'de (spec §5.4). */
export default function SearchScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <StateView
        kind="empty"
        icon={Search}
        title={t('placeholder.searchTitle')}
        body={t('common.comingInPhase', { phase: 'Faz 2' })}
      />
    </Screen>
  );
}
