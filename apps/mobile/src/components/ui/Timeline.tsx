import { Check } from '@/components/ui/icons';
import { memo } from 'react';
import { View } from 'react-native';
import { useTheme } from '@/theme/theme';
import { Text } from './Text';

export interface TimelineItem {
  key: string;
  label: string;
  state: 'done' | 'current' | 'upcoming';
  /** Biçimlendirilmiş zaman (ör. "20 Ara 14:05"). */
  time?: string | null;
}

/** Zaman çizelgesi (spec §6.5): kargo takibi ve iade takibi. Durum metinle de verilir. */
export const Timeline = memo(function Timeline({
  items,
  stateLabels,
}: {
  items: TimelineItem[];
  stateLabels: Record<TimelineItem['state'], string>;
}) {
  const theme = useTheme();
  const dot = theme.control.checkbox;
  return (
    <View accessibilityRole="list">
      {items.map((it, i) => {
        const last = i === items.length - 1;
        const active = it.state !== 'upcoming';
        return (
          <View
            key={it.key}
            accessible
            accessibilityLabel={[it.label, stateLabels[it.state], it.time]
              .filter(Boolean)
              .join(', ')}
            style={{ flexDirection: 'row', gap: theme.space[3] }}
          >
            <View style={{ alignItems: 'center', width: dot }}>
              <View
                style={{
                  width: dot,
                  height: dot,
                  borderRadius: theme.radius.pill,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor:
                    it.state === 'done'
                      ? theme.colors.success
                      : it.state === 'current'
                        ? theme.colors.primary
                        : theme.colors.surface,
                  borderWidth: it.state === 'upcoming' ? theme.borderWidth.strong : 0,
                  borderColor: theme.colors.borderStrong,
                }}
              >
                {it.state === 'done' ? (
                  <Check
                    size={theme.iconSize.sm}
                    color={theme.colors.textInverse}
                    strokeWidth={theme.iconStroke + 0.75}
                  />
                ) : null}
              </View>
              {!last ? (
                <View
                  style={{
                    flex: 1,
                    width: theme.borderWidth.focus,
                    minHeight: theme.space[6],
                    backgroundColor:
                      it.state === 'done' ? theme.colors.success : theme.colors.border,
                  }}
                />
              ) : null}
            </View>
            <View
              style={{ flex: 1, paddingBottom: last ? 0 : theme.space[4], gap: theme.space[0] }}
            >
              <Text
                variant={it.state === 'current' ? 'bodyStrong' : 'body'}
                color={active ? 'textPrimary' : 'textTertiary'}
              >
                {it.label}
              </Text>
              {it.time ? (
                <Text variant="caption" color="textSecondary">
                  {it.time}
                </Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
});
