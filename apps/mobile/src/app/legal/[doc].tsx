import { Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Badge, Screen, StateView, Text } from '@/components/ui';

const DOCS = {
  distanceSales: { title: 'legal.distanceSales', body: 'legal.distanceSalesBody' },
  preInformation: { title: 'legal.preInformation', body: 'legal.preInformationBody' },
  kvkk: { title: 'legal.kvkk', body: 'legal.kvkkBody' },
  shipping: { title: 'legal.shipping', body: 'legal.shippingBody' },
  returns: { title: 'legal.returns', body: 'legal.returnsBody' },
  privacy: { title: 'legal.privacy', body: 'legal.privacyBody' },
} as const;

/**
 * Yasal metinler (spec §1.2: taslak metin, yapıyı göstermek için yeterli; §13).
 * TODO(spec): Gerçek hukuki metinler markadan gelirse Supabase'den (store_settings / legal_documents) okunacak.
 */
export default function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const { t } = useTranslation();
  const d = DOCS[doc as keyof typeof DOCS];

  return (
    <Screen scroll edges={['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title: d ? t(d.title) : '' }} />
      {d ? (
        <>
          <Badge label={t('legal.draftNotice')} tone="warning" />
          <Text variant="title">{t(d.title)}</Text>
          <Text>{t(d.body)}</Text>
        </>
      ) : (
        <StateView kind="empty" />
      )}
    </Screen>
  );
}
