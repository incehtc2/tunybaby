import { FlashList } from '@shopify/flash-list';
import { router, Stack } from 'expo-router';
import { Bell } from '@/components/ui/icons';
import { useTranslation } from 'react-i18next';
import { Pressable, RefreshControl, View } from 'react-native';
import { Button, Screen, Skeleton, StateView, Text } from '@/components/ui';
import { useSession, useUserId } from '@/features/auth/session';
import { useMarkRead, useNotifications } from '@/features/notifications/api';
import { useIsOnline } from '@/lib/network';
import { useTheme } from '@/theme/theme';

/** Bildirim merkezi (spec §4.2 Hesabım → Bildirimler, §10). */
export default function NotificationsScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const online = useIsOnline();
  const uid = useUserId();
  const q = useNotifications();
  const markRead = useMarkRead();
  const unread = (q.data ?? []).filter((n) => !n.readAt).length;

  let body = null;
  if (!uid) {
    body = (
      <StateView
        kind="empty"
        icon={Bell}
        title={t('notifications.title')}
        body={t('notifications.loginHint')}
        actionLabel={t('auth.signIn')}
        onAction={() => {
          useSession.setState({ guest: false });
          router.push('/sign-in');
        }}
      />
    );
  } else if (q.isPending) {
    body = (
      <View style={{ gap: theme.space[3] }}>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} height={theme.space[16]} radius="card" />
        ))}
      </View>
    );
  } else if (q.isError && !q.data) {
    body = <StateView kind={online ? 'error' : 'offline'} onAction={() => void q.refetch()} />;
  } else if (!q.data?.length) {
    body = (
      <StateView
        kind="empty"
        icon={Bell}
        title={t('notifications.emptyTitle')}
        body={t('notifications.emptyBody')}
      />
    );
  }

  return (
    <Screen padded={false} edges={['left', 'right']}>
      <Stack.Screen
        options={{
          title: t('notifications.title'),
          headerRight: () =>
            unread ? (
              <Button
                label={t('notifications.markAllRead')}
                variant="ghost"
                size="sm"
                onPress={() => markRead.mutate('all')}
              />
            ) : null,
        }}
      />
      <FlashList
        data={body ? [] : q.data}
        keyExtractor={(n) => n.id}
        ListHeaderComponent={body ? <View style={{ padding: theme.gutter }}>{body}</View> : null}
        contentContainerStyle={{ paddingVertical: theme.space[2] }}
        refreshControl={
          uid ? (
            <RefreshControl
              refreshing={q.isRefetching}
              onRefresh={() => void q.refetch()}
              tintColor={theme.colors.primaryStrong}
              colors={[theme.colors.primaryStrong]}
            />
          ) : undefined
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={[
              item.title,
              item.body,
              item.readAt ? null : t('notifications.unread'),
            ]
              .filter(Boolean)
              .join(', ')}
            onPress={() => {
              if (!item.readAt) markRead.mutate([item.id]);
              if (item.orderId)
                router.push({ pathname: '/orders/[id]', params: { id: item.orderId } });
            }}
            style={({ pressed }) => ({
              flexDirection: 'row',
              gap: theme.space[3],
              paddingHorizontal: theme.gutter,
              paddingVertical: theme.space[4],
              borderBottomWidth: theme.borderWidth.hairline,
              borderBottomColor: theme.colors.border,
              backgroundColor: item.readAt ? 'transparent' : theme.colors.primarySubtle,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <View
              style={{
                width: theme.space[2],
                height: theme.space[2],
                marginTop: theme.space[2],
                borderRadius: theme.radius.pill,
                backgroundColor: item.readAt ? 'transparent' : theme.colors.primaryStrong,
              }}
            />
            <View style={{ flex: 1, gap: theme.space[1] }}>
              <Text variant={item.readAt ? 'body' : 'bodyStrong'}>{item.title}</Text>
              <Text variant="caption" color="textSecondary">
                {item.body}
              </Text>
              <Text variant="caption" color="textTertiary">
                {new Date(item.createdAt).toLocaleString('tr-TR', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </Screen>
  );
}
