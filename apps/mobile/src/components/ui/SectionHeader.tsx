import { ChevronRight } from '@/components/ui/icons';
import { memo } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '@/theme/theme';
import { Text } from './Text';

/** Bölüm başlığı + isteğe bağlı "Tümünü gör" bağlantısı. */
export const SectionHeader = memo(function SectionHeader({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const theme = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: theme.gutter,
        gap: theme.space[3],
      }}
    >
      <Text variant="heading" style={{ flexShrink: 1 }}>
        {title}
      </Text>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`${title}: ${actionLabel}`}
          onPress={onAction}
          hitSlop={theme.space[3]}
          style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space[1] }}
        >
          <Text variant="label" color="primaryStrong">
            {actionLabel}
          </Text>
          <ChevronRight
            size={theme.iconSize.sm}
            color={theme.colors.primaryStrong}
            strokeWidth={theme.iconStroke}
          />
        </Pressable>
      ) : null}
    </View>
  );
});
