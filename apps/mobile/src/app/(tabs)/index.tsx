import { Compass } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Screen, StateView } from '@/components/ui';

/** Keşfet (ana sayfa). İçerik Faz 2'de (spec §5.2). */
export default function DiscoverScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <StateView
        kind="empty"
        icon={Compass}
        title={t('placeholder.discoverTitle')}
        body={t('common.comingInPhase', { phase: 'Faz 2' })}
      />
    </Screen>
  );
}
