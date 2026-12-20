import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Clock, LayoutGrid, Search as SearchIcon, X } from '@/components/ui/icons';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Button, FilterChip, IconButton, Screen, StateView, Text } from '@/components/ui';
import { ProductListing } from '@/features/catalog/components/ProductListing';
import { usePopularSearches, useSuggestions } from '@/features/catalog/queries';
import { useRecent } from '@/features/catalog/recent';
import { useCatalogQuery } from '@/features/catalog/use-catalog-query';
import { SUPPORT_EMAIL } from '@/lib/config';
import { useDebouncedValue } from '@/lib/hooks';
import { useTheme } from '@/theme/theme';

/**
 * Arama (spec §5.4): açılınca klavye açılır; yazarken öneriler (ürün + kategori, yazım hatası
 * toleranslı); boşken son aramalar (silinebilir) ve popüler aramalar; sonuçta filtre/sıralama.
 */
export default function SearchScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ q?: string }>();
  const submitted = params.q?.trim() || null;
  const [text, setText] = useState(submitted ?? '');
  const [editing, setEditing] = useState(!submitted);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const debounced = useDebouncedValue(text, 250);
  const suggestions = useSuggestions(editing ? debounced : '');
  const popular = usePopularSearches();
  const { searches, addSearch, removeSearch, clearSearches } = useRecent();
  const [query, setQuery] = useCatalogQuery({});

  useEffect(() => {
    if (!submitted) setTimeout(() => inputRef.current?.focus(), 100);
  }, [submitted]);

  const submit = (q: string) => {
    const v = q.trim();
    if (!v) return;
    addSearch(v);
    setText(v);
    setEditing(false);
    inputRef.current?.blur();
    router.setParams({ q: v });
  };

  const clear = () => {
    setText('');
    setEditing(true);
    router.setParams({ q: undefined });
    inputRef.current?.focus();
  };

  const searchBar = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space[1],
        paddingHorizontal: theme.gutter - theme.space[2],
        paddingVertical: theme.space[2],
      }}
    >
      {submitted && !editing ? (
        <IconButton icon={ArrowLeft} label={t('common.back')} onPress={clear} />
      ) : null}
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.space[2],
          minHeight: theme.control.heightMd,
          paddingLeft: theme.space[4],
          borderRadius: theme.radius.pill,
          backgroundColor: theme.colors.surface,
        }}
      >
        <SearchIcon
          size={theme.iconSize.md}
          color={theme.colors.textSecondary}
          strokeWidth={theme.iconStroke}
        />
        <TextInput
          ref={inputRef}
          value={text}
          onChangeText={(v) => {
            setText(v);
            setEditing(true);
          }}
          onFocus={() => setEditing(true)}
          onSubmitEditing={() => submit(text)}
          placeholder={t('search.placeholder')}
          placeholderTextColor={theme.colors.textTertiary}
          accessibilityLabel={t('search.placeholder')}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
          maxLength={80}
          style={{
            flex: 1,
            color: theme.colors.textPrimary,
            fontFamily: theme.typography.body.fontFamily,
            fontSize: theme.typography.body.fontSize,
            paddingVertical: theme.space[3],
          }}
        />
        {text ? (
          <IconButton icon={X} label={t('search.clear')} color="textSecondary" onPress={clear} />
        ) : null}
      </View>
    </View>
  );

  // Sonuç modu
  if (submitted && !editing) {
    return (
      <Screen padded={false}>
        {searchBar}
        <ProductListing
          query={{ ...query, q: submitted }}
          onQueryChange={(q) => setQuery({ ...q, q: submitted })}
          header={
            <View style={{ paddingHorizontal: theme.gutter }}>
              <Text variant="subheading">{t('search.resultsFor', { query: submitted })}</Text>
            </View>
          }
          emptyState={
            <View>
              <StateView
                kind="empty"
                icon={SearchIcon}
                title={t('search.noResultsTitle', { query: submitted })}
                body={t('search.noResultsBody')}
              />
              <View
                style={{
                  alignItems: 'center',
                  gap: theme.space[4],
                  paddingHorizontal: theme.gutter,
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: theme.space[2],
                    justifyContent: 'center',
                  }}
                >
                  {(popular.data ?? []).map((p) => (
                    <FilterChip key={p} label={p} onPress={() => submit(p)} />
                  ))}
                </View>
                <Button
                  label={t('search.noResultsContact')}
                  variant="ghost"
                  onPress={() =>
                    void Linking.openURL(
                      `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(submitted)}`,
                    )
                  }
                />
              </View>
            </View>
          }
        />
      </Screen>
    );
  }

  const showSuggestions = debounced.trim().length >= 2;

  return (
    <Screen padded={false}>
      {searchBar}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: theme.gutter,
          paddingBottom: theme.space[8],
          gap: theme.space[6],
        }}
      >
        {showSuggestions ? (
          <View accessibilityRole="list">
            {(suggestions.data ?? []).map((s) => (
              <Pressable
                key={`${s.kind}-${s.slug}`}
                accessibilityRole="link"
                accessibilityLabel={
                  s.kind === 'category' ? `${s.label}, ${t('search.suggestionCategory')}` : s.label
                }
                onPress={() => {
                  addSearch(s.label);
                  router.push(s.kind === 'category' ? `/category/${s.slug}` : `/product/${s.slug}`);
                }}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.space[3],
                  minHeight: theme.layout.minTouchTarget,
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                {s.kind === 'category' ? (
                  <LayoutGrid
                    size={theme.iconSize.md}
                    color={theme.colors.textSecondary}
                    strokeWidth={theme.iconStroke}
                  />
                ) : (
                  <SearchIcon
                    size={theme.iconSize.md}
                    color={theme.colors.textSecondary}
                    strokeWidth={theme.iconStroke}
                  />
                )}
                <Text style={{ flex: 1 }}>{s.label}</Text>
                {s.kind === 'category' ? (
                  <Text variant="caption" color="textTertiary">
                    {t('search.suggestionCategory')}
                  </Text>
                ) : null}
              </Pressable>
            ))}
            <Button
              label={t('search.submit')}
              variant="secondary"
              icon={SearchIcon}
              onPress={() => submit(text)}
            />
          </View>
        ) : (
          <>
            {searches.length ? (
              <View style={{ gap: theme.space[2] }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Text variant="subheading">{t('search.recent')}</Text>
                  <Button
                    label={t('search.clearRecent')}
                    variant="ghost"
                    size="sm"
                    onPress={clearSearches}
                  />
                </View>
                {searches.map((s) => (
                  <View
                    key={s}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space[3] }}
                  >
                    <Clock
                      size={theme.iconSize.md}
                      color={theme.colors.textSecondary}
                      strokeWidth={theme.iconStroke}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={s}
                      onPress={() => submit(s)}
                      style={{
                        flex: 1,
                        minHeight: theme.layout.minTouchTarget,
                        justifyContent: 'center',
                      }}
                    >
                      <Text>{s}</Text>
                    </Pressable>
                    <IconButton
                      icon={X}
                      label={t('search.removeRecent', { query: s })}
                      color="textSecondary"
                      onPress={() => removeSearch(s)}
                    />
                  </View>
                ))}
              </View>
            ) : null}
            {popular.data?.length ? (
              <View style={{ gap: theme.space[3] }}>
                <Text variant="subheading">{t('search.popular')}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] }}>
                  {popular.data.map((p) => (
                    <FilterChip key={p} label={p} onPress={() => submit(p)} />
                  ))}
                </View>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
