import { router } from 'expo-router';
import { ChevronDown, ChevronRight, ChevronUp } from '@/components/ui/icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { CategoryIcon } from '@/components/product/CategoryIcon';
import { Screen, Skeleton, StateView, Text } from '@/components/ui';
import { useCategories } from '@/features/catalog/queries';
import type { CategoryNode } from '@/features/catalog/types';
import { useIsOnline } from '@/lib/network';
import { useTheme } from '@/theme/theme';

function Row({
  label,
  onPress,
  icon,
  expanded,
  depth = 0,
}: {
  label: string;
  onPress: () => void;
  icon?: string | null;
  expanded?: boolean;
  depth?: number;
}) {
  const theme = useTheme();
  const Chevron = expanded === undefined ? ChevronRight : expanded ? ChevronUp : ChevronDown;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space[3],
        minHeight: theme.layout.minTouchTarget + theme.space[2],
        paddingLeft: depth ? theme.space[12] : 0,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      {icon !== undefined ? <CategoryIcon name={icon} /> : null}
      <Text variant={depth ? 'body' : 'bodyStrong'} style={{ flex: 1 }}>
        {label}
      </Text>
      <Chevron
        size={theme.iconSize.md}
        color={theme.colors.textSecondary}
        strokeWidth={theme.iconStroke}
      />
    </Pressable>
  );
}

/** Kategoriler sekmesi (spec §4.2): üst kategori → alt kategoriler → ürün listesi. */
export default function CategoriesScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const online = useIsOnline();
  const { tree, isPending, isError, refetch } = useCategories();
  const [open, setOpen] = useState<string | null>(null);

  const go = (slug: string) => router.push(`/category/${slug}`);

  let body;
  if (isPending) {
    body = (
      <View style={{ gap: theme.space[4] }}>
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} height={theme.space[10]} radius="card" />
        ))}
      </View>
    );
  } else if (isError && !tree.length) {
    body = <StateView kind={online ? 'error' : 'offline'} onAction={() => void refetch()} />;
  } else {
    body = tree.map((root: CategoryNode) => (
      <View
        key={root.id}
        style={{
          borderBottomWidth: theme.borderWidth.hairline,
          borderBottomColor: theme.colors.border,
        }}
      >
        <Row
          label={root.name}
          icon={root.icon}
          expanded={root.children.length ? open === root.id : undefined}
          onPress={() =>
            root.children.length ? setOpen(open === root.id ? null : root.id) : go(root.slug)
          }
        />
        {open === root.id ? (
          <View style={{ paddingBottom: theme.space[2] }}>
            <Row
              label={`${t('catalog.allIn')} · ${root.name}`}
              depth={1}
              onPress={() => go(root.slug)}
            />
            {root.children.map((c) => (
              <Row key={c.id} label={c.name} depth={1} onPress={() => go(c.slug)} />
            ))}
          </View>
        ) : null}
      </View>
    ));
  }

  return (
    <Screen padded={false}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: theme.gutter,
          paddingVertical: theme.space[4],
          gap: theme.space[2],
        }}
      >
        <Text variant="title" style={{ marginBottom: theme.space[2] }}>
          {t('tabs.categories')}
        </Text>
        {body}
      </ScrollView>
    </Screen>
  );
}
