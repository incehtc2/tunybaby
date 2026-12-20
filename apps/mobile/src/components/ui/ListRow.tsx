import { ChevronRight, type LucideIcon } from '@/components/ui/icons';
import { memo } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '@/theme/theme';
import { Text } from './Text';

/** Menü satırı: ikon, başlık, isteğe bağlı açıklama/sayaç ve ok. */
export const ListRow = memo(function ListRow({
  icon: Icon,
  label,
  detail,
  count,
  onPress,
}: {
  icon?: LucideIcon;
  label: string;
  detail?: string;
  count?: number;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[label, detail, count ? String(count) : null].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space[3],
        minHeight: theme.layout.minTouchTarget + theme.space[2],
        borderBottomWidth: theme.borderWidth.hairline,
        borderBottomColor: theme.colors.border,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      {Icon ? (
        <Icon
          size={theme.iconSize.md}
          color={theme.colors.primaryStrong}
          strokeWidth={theme.iconStroke}
        />
      ) : null}
      <View style={{ flex: 1 }}>
        <Text>{label}</Text>
        {detail ? (
          <Text variant="caption" color="textSecondary">
            {detail}
          </Text>
        ) : null}
      </View>
      {count ? (
        <View
          style={{
            minWidth: theme.space[6],
            paddingHorizontal: theme.space[2],
            borderRadius: theme.radius.pill,
            backgroundColor: theme.colors.primaryStrong,
            alignItems: 'center',
          }}
        >
          <Text variant="label" color="textInverse" tabular>
            {count}
          </Text>
        </View>
      ) : null}
      <ChevronRight
        size={theme.iconSize.md}
        color={theme.colors.textSecondary}
        strokeWidth={theme.iconStroke}
      />
    </Pressable>
  );
});
