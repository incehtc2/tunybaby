import { Check, CircleAlert } from '@/components/ui/icons';
import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme/theme';
import { Text } from './Text';

export interface CheckboxProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  /** Etiketin altında ek içerik (ör. "Aydınlatma metni" bağlantısı). */
  children?: ReactNode;
  error?: string;
  disabled?: boolean;
}

/** KVKK ve ticari ileti onayı gibi ayrı onay kutuları için (spec §5.1). */
export const Checkbox = memo(function Checkbox({
  checked,
  onChange,
  label,
  children,
  error,
  disabled,
}: CheckboxProps) {
  const theme = useTheme();
  const size = theme.control.checkbox;
  return (
    <View style={{ gap: theme.space[1] }}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        accessibilityState={{ checked, disabled }}
        accessibilityHint={error}
        disabled={disabled}
        onPress={() => onChange(!checked)}
        style={[styles.row, { gap: theme.space[3], minHeight: theme.layout.minTouchTarget }]}
      >
        <View
          style={{
            width: size,
            height: size,
            marginTop: theme.space[0],
            borderRadius: theme.radius.sm,
            borderWidth: theme.borderWidth.strong,
            borderColor: error
              ? theme.colors.error
              : checked
                ? theme.colors.primaryStrong
                : theme.colors.borderStrong,
            backgroundColor: checked ? theme.colors.primaryStrong : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {checked ? (
            <Check
              size={theme.iconSize.sm}
              color={theme.colors.textInverse}
              strokeWidth={theme.iconStroke + 0.75}
            />
          ) : null}
        </View>
        <View style={styles.flex}>
          <Text variant="caption">{label}</Text>
          {children}
        </View>
      </Pressable>
      {error ? (
        <View style={[styles.row, { gap: theme.space[1] }]} accessibilityLiveRegion="polite">
          <CircleAlert
            size={theme.iconSize.sm}
            color={theme.colors.error}
            strokeWidth={theme.iconStroke}
          />
          <Text variant="caption" color="error" style={styles.flex}>
            {error}
          </Text>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
});
