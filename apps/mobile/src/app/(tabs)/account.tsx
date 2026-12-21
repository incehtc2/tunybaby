import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { Bell, CircleHelp, FileText, MapPin, Package, Search } from '@/components/ui/icons';
import { Badge, Button, Checkbox, Input, ListRow, Screen, Text } from '@/components/ui';
import { deleteAccount, signOut } from '@/features/auth/api';
import { useSession } from '@/features/auth/session';
import { useCampaignPreference, useUnreadCount } from '@/features/notifications/api';
import { env } from '@/lib/env';
import { usePreferences, type ThemePreference } from '@/lib/preferences';
import { useTheme } from '@/theme/theme';

/**
 * Hesabım (spec §4.1, §4.2, §5.11): siparişler, adresler, bildirimler, bildirim tercihleri,
 * görünüm, yasal metinler, çıkış ve tam çalışan hesap silme (spec §1.2).
 */
export default function AccountScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const session = useSession((s) => s.session);
  const themePref = usePreferences((s) => s.theme);
  const setTheme = usePreferences((s) => s.setTheme);
  const [deleting, setDeleting] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [busy, setBusy] = useState(false);
  const unread = useUnreadCount();
  const campaign = useCampaignPreference();

  const name = session?.user.user_metadata?.full_name as string | undefined;

  const themes: { value: ThemePreference; label: string }[] = [
    { value: 'system', label: t('account.themeSystem') },
    { value: 'light', label: t('account.themeLight') },
    { value: 'dark', label: t('account.themeDark') },
  ];

  const confirmDelete = async () => {
    setBusy(true);
    const res = await deleteAccount();
    setBusy(false);
    if (res.ok) Alert.alert(t('account.deleted'));
    else Alert.alert(t('state.errorTitle'), t(res.error));
  };

  return (
    <Screen scroll>
      <View style={{ gap: theme.space[2] }}>
        <Badge label={t('common.demo')} tone="brand" />
        {session ? (
          <Text variant="title">
            {name ? t('account.greeting', { name }) : t('account.greetingNoName')}
          </Text>
        ) : (
          <>
            <Text variant="title">{t('account.guestTitle')}</Text>
            <Text color="textSecondary">{t('account.guestBody')}</Text>
          </>
        )}
      </View>

      {!session ? (
        <View style={{ gap: theme.space[3] }}>
          <Button label={t('auth.signIn')} fullWidth onPress={() => router.push('/sign-in')} />
          <Button
            label={t('auth.signUp')}
            variant="secondary"
            fullWidth
            onPress={() => router.push('/sign-up')}
          />
        </View>
      ) : null}

      <View>
        <ListRow
          icon={Package}
          label={t('accountMenu.orders')}
          onPress={() => router.push('/orders')}
        />
        {session ? (
          <>
            <ListRow
              icon={MapPin}
              label={t('accountMenu.addresses')}
              onPress={() => router.push('/addresses')}
            />
            <ListRow
              icon={Bell}
              label={t('accountMenu.notifications')}
              count={unread}
              onPress={() => router.push('/notifications')}
            />
          </>
        ) : (
          <ListRow
            icon={Search}
            label={t('accountMenu.lookup')}
            onPress={() => router.push('/orders/lookup')}
          />
        )}
        <ListRow
          icon={CircleHelp}
          label={t('accountMenu.help')}
          onPress={() => router.push('/help')}
        />
        <ListRow
          icon={FileText}
          label={t('accountMenu.legal')}
          onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'kvkk' } })}
        />
      </View>

      {session ? (
        <View style={{ gap: theme.space[3] }}>
          <Text variant="subheading">{t('settings.notifications')}</Text>
          {/* Spec §5.11: sipariş bildirimleri zorunlu, kapatılamaz */}
          <Checkbox
            checked
            disabled
            onChange={() => undefined}
            label={t('settings.orderNotifications')}
          >
            <Text variant="caption" color="textSecondary">
              {t('settings.orderNotificationsHint')}
            </Text>
          </Checkbox>
          <Checkbox
            checked={campaign.enabled}
            disabled={campaign.isPending}
            onChange={campaign.setEnabled}
            label={t('settings.campaignNotifications')}
          >
            <Text variant="caption" color="textSecondary">
              {t('settings.campaignNotificationsHint')}
            </Text>
          </Checkbox>
        </View>
      ) : null}

      <View
        style={{ gap: theme.space[3] }}
        accessibilityRole="radiogroup"
        accessibilityLabel={t('account.appearance')}
      >
        <Text variant="subheading">{t('account.appearance')}</Text>
        <View style={{ flexDirection: 'row', gap: theme.space[2], flexWrap: 'wrap' }}>
          {themes.map((o) => (
            <Button
              key={o.value}
              label={o.label}
              size="sm"
              variant={themePref === o.value ? 'primary' : 'secondary'}
              accessibilityRole="radio"
              accessibilityState={{ selected: themePref === o.value }}
              onPress={() => setTheme(o.value)}
            />
          ))}
        </View>
      </View>

      {session ? (
        <View style={{ gap: theme.space[3] }}>
          <Text variant="subheading">{t('account.privacy')}</Text>
          <Button
            label={t('auth.signOut')}
            variant="secondary"
            fullWidth
            onPress={() => void signOut()}
          />
          {!deleting ? (
            <Button
              label={t('account.deleteAccount')}
              variant="ghost"
              fullWidth
              onPress={() => setDeleting(true)}
            />
          ) : (
            <View
              style={{
                gap: theme.space[3],
                padding: theme.space[4],
                borderRadius: theme.radius.card,
                backgroundColor: theme.colors.errorBg,
              }}
            >
              <Text variant="bodyStrong" color="error">
                {t('account.deleteTitle')}
              </Text>
              <Text variant="caption">{t('account.deleteBody')}</Text>
              <Input
                label={t('account.deleteConfirmLabel')}
                value={confirmText}
                onChangeText={setConfirmText}
                autoCapitalize="characters"
              />
              <Button
                label={t('account.deleteConfirm')}
                variant="destructive"
                fullWidth
                loading={busy}
                disabled={
                  confirmText.trim().toLocaleUpperCase('tr-TR') !== t('account.deleteConfirmWord')
                }
                onPress={confirmDelete}
              />
              <Button
                label={t('common.cancel')}
                variant="ghost"
                fullWidth
                onPress={() => setDeleting(false)}
              />
            </View>
          )}
        </View>
      ) : null}

      {env.appEnv !== 'production' ? (
        <Button
          label={t('devShowcase.title')}
          variant="ghost"
          size="sm"
          onPress={() => router.push('/dev/components')}
        />
      ) : null}

      <Text variant="caption" color="textTertiary" align="center">
        {t('account.version', { version: Constants.expoConfig?.version ?? '-', env: env.appEnv })}
      </Text>
    </Screen>
  );
}
