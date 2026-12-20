import { normalizeTr, PROVINCES } from '@tuny/domain';
import { ChevronDown } from '@/components/ui/icons';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, View } from 'react-native';
import { BottomSheet, Input, Text } from '@/components/ui';
import { useTheme } from '@/theme/theme';

/** İl seçici (spec §5.8: adres formu il/ilçe seçici içerir). Türkçe duyarsız arama. */
export function ProvincePicker({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const n = normalizeTr(q);
    return n
      ? PROVINCES.filter((p) => normalizeTr(p).includes(n))
      : [...PROVINCES].sort((a, b) => a.localeCompare(b, 'tr'));
  }, [q]);

  return (
    <View style={{ gap: theme.space[2] }}>
      <Text variant="label">{t('checkout.city')}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('checkout.city')}: ${value || t('checkout.cityPick')}`}
        accessibilityHint={error}
        onPress={() => setOpen(true)}
        style={{
          minHeight: theme.control.heightMd,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: theme.space[4],
          borderRadius: theme.radius.card,
          borderWidth: error ? theme.borderWidth.focus : theme.borderWidth.hairline,
          borderColor: error ? theme.colors.error : theme.colors.borderStrong,
          backgroundColor: theme.colors.surfaceRaised,
        }}
      >
        <Text color={value ? 'textPrimary' : 'textTertiary'}>
          {value || t('checkout.cityPick')}
        </Text>
        <ChevronDown
          size={theme.iconSize.md}
          color={theme.colors.textSecondary}
          strokeWidth={theme.iconStroke}
        />
      </Pressable>
      {error ? (
        <Text variant="caption" color="error">
          {error}
        </Text>
      ) : null}
      <BottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={t('checkout.cityPick')}
        scroll={false}
      >
        <Input label={t('search.placeholder')} value={q} onChangeText={setQ} autoCorrect={false} />
        <FlatList
          data={list}
          keyExtractor={(p) => p}
          keyboardShouldPersistTaps="handled"
          style={{ maxHeight: theme.space[16] * 6 }}
          initialNumToRender={20}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ checked: item === value }}
              onPress={() => {
                onChange(item);
                setOpen(false);
                setQ('');
              }}
              style={{ minHeight: theme.layout.minTouchTarget, justifyContent: 'center' }}
            >
              <Text
                variant={item === value ? 'bodyStrong' : 'body'}
                color={item === value ? 'primaryStrong' : 'textPrimary'}
              >
                {item}
              </Text>
            </Pressable>
          )}
        />
      </BottomSheet>
    </View>
  );
}
