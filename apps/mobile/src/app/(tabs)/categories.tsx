import { LayoutGrid } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Screen, StateView } from '@/components/ui';

/** Kategoriler. İçerik Faz 2'de (spec §5.3). */
export default function CategoriesScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <StateView
        kind="empty"
        icon={LayoutGrid}
        title={t('placeholder.categoriesTitle')}
        body={t('common.comingInPhase', { phase: 'Faz 2' })}
      />
    </Screen>
  );
}
