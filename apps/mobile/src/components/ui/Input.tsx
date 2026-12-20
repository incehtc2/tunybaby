import { CircleAlert, Eye, EyeOff } from '@/components/ui/icons';
import { forwardRef, memo, useId, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '@/theme/theme';
import { Text } from './Text';

export interface InputProps extends Omit<TextInputProps, 'style'> {
  label: string;
  helper?: string;
  /** Çevrilmiş hata metni. Yalnızca renkle değil, ikon ve metinle gösterilir (spec §7). */
  error?: string;
  secureToggle?: boolean;
}

/** Etiket üstte, yardımcı metin/hata altta, belirgin odak çerçevesi (spec §6.5). */
export const Input = memo(
  forwardRef<ComponentRef<typeof TextInput>, InputProps>(function Input(
    { label, helper, error, secureToggle, secureTextEntry, onFocus, onBlur, ...rest },
    ref,
  ) {
    const theme = useTheme();
    const { t } = useTranslation();
    const [focused, setFocused] = useState(false);
    const [hidden, setHidden] = useState(true);
    const id = useId();

    const borderColor = error
      ? theme.colors.error
      : focused
        ? theme.colors.focusRing
        : theme.colors.borderStrong;

    return (
      <View style={{ gap: theme.space[2] }}>
        <Text variant="label" nativeID={`${id}-label`}>
          {label}
        </Text>
        <View
          style={[
            styles.field,
            {
              minHeight: theme.control.heightMd,
              borderRadius: theme.radius.card,
              borderWidth: focused || error ? theme.borderWidth.focus : theme.borderWidth.hairline,
              borderColor,
              backgroundColor: theme.colors.surfaceRaised,
              paddingHorizontal: theme.space[4],
            },
          ]}
        >
          <TextInput
            ref={ref}
            accessibilityLabel={label}
            accessibilityLabelledBy={`${id}-label`}
            accessibilityHint={error ?? helper}
            aria-invalid={!!error}
            placeholderTextColor={theme.colors.textTertiary}
            selectionColor={theme.colors.primaryStrong}
            secureTextEntry={secureToggle ? hidden : secureTextEntry}
            allowFontScaling
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            style={[
              styles.input,
              {
                color: theme.colors.textPrimary,
                fontFamily: theme.typography.body.fontFamily,
                fontSize: theme.typography.body.fontSize,
                paddingVertical: theme.space[3],
              },
            ]}
            {...rest}
          />
          {secureToggle ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={hidden ? t('a11y.passwordShow') : t('a11y.passwordHide')}
              onPress={() => setHidden((h) => !h)}
              hitSlop={theme.space[3]}
              style={{ padding: theme.space[1] }}
            >
              {hidden ? (
                <Eye
                  size={theme.iconSize.md}
                  color={theme.colors.textSecondary}
                  strokeWidth={theme.iconStroke}
                />
              ) : (
                <EyeOff
                  size={theme.iconSize.md}
                  color={theme.colors.textSecondary}
                  strokeWidth={theme.iconStroke}
                />
              )}
            </Pressable>
          ) : null}
        </View>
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
        ) : helper ? (
          <Text variant="caption" color="textSecondary">
            {helper}
          </Text>
        ) : null}
      </View>
    );
  }),
);

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
});
