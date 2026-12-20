import { CircleAlert, Inbox, WifiOff, type LucideIcon } from '@/components/ui/icons';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useTheme } from '@/theme/theme';
import { Button } from './Button';
import { Text } from './Text';

export type StateKind = 'empty' | 'error' | 'offline';

export interface StateViewProps {
  kind: StateKind;
  title?: string;
  body?: string;
  icon?: LucideIcon;
  actionLabel?: string;
  onAction?: () => void;
}

const defaults: Record<
  StateKind,
  {
    icon: LucideIcon;
    title: 'state.emptyTitle' | 'state.errorTitle' | 'state.offlineTitle';
    body?: 'state.errorBody' | 'state.offlineBody';
  }
> = {
  empty: { icon: Inbox, title: 'state.emptyTitle' },
  error: { icon: CircleAlert, title: 'state.errorTitle', body: 'state.errorBody' },
  offline: { icon: WifiOff, title: 'state.offlineTitle', body: 'state.offlineBody' },
};

/**
 * Boş, hata ve çevrimdışı durumları için ortak görünüm (spec §5: her ekran bu durumları içerir).
 * Hata ve çevrimdışıda varsayılan eylem "Tekrar dene"dir.
 */
export const StateView = memo(function StateView({
  kind,
  title,
  body,
  icon,
  actionLabel,
  onAction,
}: StateViewProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const d = defaults[kind];
  const Icon = icon ?? d.icon;
  const resolvedBody = body ?? (d.body ? t(d.body) : undefined);
  const resolvedAction =
    actionLabel ?? (kind !== 'empty' && onAction ? t('common.retry') : undefined);

  return (
    <View
      accessibilityLiveRegion={kind === 'empty' ? 'none' : 'polite'}
      style={{
        flexGrow: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: theme.space[4],
        paddingHorizontal: theme.gutter,
        paddingVertical: theme.space[12],
      }}
    >
      <View
        style={{
          padding: theme.space[5],
          borderRadius: theme.radius.pill,
          backgroundColor: kind === 'error' ? theme.colors.errorBg : theme.colors.primarySubtle,
        }}
      >
        <Icon
          size={theme.iconSize.xl}
          color={kind === 'error' ? theme.colors.error : theme.colors.primaryStrong}
          strokeWidth={theme.iconStroke}
        />
      </View>
      <Text variant="subheading" align="center">
        {title ?? t(d.title)}
      </Text>
      {resolvedBody ? (
        <Text variant="body" color="textSecondary" align="center">
          {resolvedBody}
        </Text>
      ) : null}
      {resolvedAction && onAction ? (
        <Button label={resolvedAction} variant="secondary" onPress={onAction} />
      ) : null}
    </View>
  );
});
