import { useQueryClient } from '@tanstack/react-query';
import { Redirect, Stack } from 'expo-router';
import { MapPin, Plus } from '@/components/ui/icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import {
  Badge,
  BottomSheet,
  Button,
  Screen,
  Skeleton,
  StateView,
  Text,
  toast,
} from '@/components/ui';
import { useSession, useUserId } from '@/features/auth/session';
import { saveAddress, useAddresses, type SavedAddress } from '@/features/cart/api';
import { AddressForm } from '@/features/cart/AddressForm';
import { useIsOnline } from '@/lib/network';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/theme/theme';

/** Adreslerim (spec §5.11): liste, ekleme, silme, varsayılan adres. RLS: yalnızca sahibi. */
export default function AddressesScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const online = useIsOnline();
  const uid = useUserId();
  const session = useSession((s) => s.session);
  const qc = useQueryClient();
  const q = useAddresses(!!uid);
  const [adding, setAdding] = useState(false);

  if (!uid) return <Redirect href="/sign-in" />;

  const refresh = () => qc.invalidateQueries({ queryKey: ['addresses'] });

  const makeDefault = async (a: SavedAddress) => {
    await supabase
      .from('addresses')
      .update({ is_default: false })
      .eq('user_id', uid)
      .eq('is_default', true);
    await supabase.from('addresses').update({ is_default: true }).eq('id', a.id);
    void refresh();
  };

  const remove = (a: SavedAddress) =>
    Alert.alert(t('addresses.deleteConfirm', { title: a.title }), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('addresses.delete'),
        style: 'destructive',
        onPress: async () => {
          await supabase.from('addresses').delete().eq('id', a.id);
          void refresh();
        },
      },
    ]);

  let body;
  if (q.isPending) body = <Skeleton height={theme.space[16] * 2} radius="card" />;
  else if (q.isError && !q.data)
    body = <StateView kind={online ? 'error' : 'offline'} onAction={() => void q.refetch()} />;
  else if (!q.data?.length)
    body = (
      <StateView
        kind="empty"
        icon={MapPin}
        title={t('addresses.emptyTitle')}
        body={t('addresses.emptyBody')}
      />
    );
  else
    body = q.data.map((a) => (
      <View
        key={a.id}
        style={{
          padding: theme.space[4],
          borderRadius: theme.radius.card,
          backgroundColor: theme.colors.surface,
          gap: theme.space[2],
        }}
      >
        <View
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Text variant="bodyStrong">{a.title}</Text>
          {a.isDefault ? <Badge label={t('addresses.default')} tone="brand" /> : null}
        </View>
        <Text variant="caption" color="textSecondary">
          {`${a.fullName} · ${a.phone}\n${a.addressLine}\n${a.district} / ${a.city}`}
        </Text>
        <View style={{ flexDirection: 'row', gap: theme.space[2] }}>
          {!a.isDefault ? (
            <Button
              label={t('addresses.makeDefault')}
              size="sm"
              variant="secondary"
              onPress={() => void makeDefault(a)}
            />
          ) : null}
          <Button
            label={t('addresses.delete')}
            size="sm"
            variant="ghost"
            onPress={() => remove(a)}
          />
        </View>
      </View>
    ));

  return (
    <Screen scroll edges={['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title: t('addresses.title') }} />
      {body}
      <Button label={t('addresses.add')} icon={Plus} fullWidth onPress={() => setAdding(true)} />
      <BottomSheet visible={adding} onClose={() => setAdding(false)} title={t('addresses.add')}>
        <AddressForm
          initialName={session?.user.user_metadata?.full_name as string | undefined}
          submitLabel={t('common.save')}
          onSubmit={async (a) => {
            try {
              await saveAddress(uid, a, !q.data?.length);
              toast(t('addresses.saved'));
              setAdding(false);
              void refresh();
            } catch {
              toast(t('state.errorBody'));
            }
          }}
        />
      </BottomSheet>
    </Screen>
  );
}
