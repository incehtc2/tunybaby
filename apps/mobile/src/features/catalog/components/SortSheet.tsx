import { SORT_KEYS, type SortKey } from '@tuny/domain';
import { Check } from '@/components/ui/icons';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { BottomSheet, Text } from '@/components/ui';
import { useTheme } from '@/theme/theme';

/** Sıralama alt sayfası (spec §5.3). Seçim anında uygulanır. */
export function SortSheet({
  visible,
  onClose,
  value,
  onChange,
}: {
  visible: boolean;
  onClose: () => void;
  value: SortKey;
  onChange: (s: SortKey) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('catalog.sort')} scroll={false}>
      <View accessibilityRole="radiogroup" style={{ marginVertical: -theme.space[2] }}>
        {SORT_KEYS.map((k) => {
          const selected = k === value;
          return (
            <Pressable
              key={k}
              accessibilityRole="radio"
              accessibilityLabel={t(`catalog.sortOptions.${k}`)}
              accessibilityState={{ checked: selected }}
              onPress={() => {
                onChange(k);
                onClose();
              }}
              style={({ pressed }) => ({
                minHeight: theme.layout.minTouchTarget,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Text
                variant={selected ? 'bodyStrong' : 'body'}
                color={selected ? 'primaryStrong' : 'textPrimary'}
              >
                {t(`catalog.sortOptions.${k}`)}
              </Text>
              {selected ? (
                <Check
                  size={theme.iconSize.md}
                  color={theme.colors.primaryStrong}
                  strokeWidth={theme.iconStroke}
                />
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}
