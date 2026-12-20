import {
  activeChips,
  countActiveFilters,
  EMPTY_FILTERS,
  formatMoney,
  removeChip,
  type CatalogQuery,
  type FilterChip as Chip,
} from '@tuny/domain';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { ArrowUpDown, LayoutGrid, Rows3, SlidersHorizontal } from '@/components/ui/icons';
import { useCallback, useState, type ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';
import { ProductCard } from '@/components/product/ProductCard';
import { Button, FilterChip, IconButton, Skeleton, StateView, Text } from '@/components/ui';
import { useFavorites } from '@/features/favorites/favorites';
import { useIsOnline } from '@/lib/network';
import { usePreferences } from '@/lib/preferences';
import { useTheme } from '@/theme/theme';
import { useProductList } from '../queries';
import { FilterSheet } from './FilterSheet';
import { SortSheet } from './SortSheet';

export interface ProductListingProps {
  query: CatalogQuery;
  onQueryChange: (q: CatalogQuery) => void;
  /** Listenin üstünde, araç çubuğundan önce (başlık, alt kategori çipleri). */
  header?: ReactElement;
  /** Sonuç yoksa gösterilecek özel boş durum (ör. aramada "Bize yaz"). */
  emptyState?: ReactElement;
}

function GridSkeleton({ columns }: { columns: number }) {
  const theme = useTheme();
  return (
    <View
      accessibilityLabel={undefined}
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: theme.gutter,
        gap: theme.space[4],
      }}
    >
      {Array.from({ length: columns === 2 ? 4 : 2 }, (_, i) => (
        <View key={i} style={{ width: columns === 2 ? '47%' : '100%', gap: theme.space[2] }}>
          <Skeleton aspectRatio={theme.layout.productImageAspect} radius="card" />
          <Skeleton height={theme.space[4]} width="85%" />
          <Skeleton height={theme.space[4]} width="45%" />
        </View>
      ))}
    </View>
  );
}

/**
 * Ürün listesi (PLP, spec §5.3): kategori, koleksiyon ve arama sonuçları için ortak.
 * Durumlar: yükleniyor (iskelet), boş, hata, çevrimdışı (önbellekten gösterim + şerit).
 */
export function ProductListing({ query, onQueryChange, header, emptyState }: ProductListingProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const online = useIsOnline();
  const list = useProductList(query);
  const { isFavorite, toggle } = useFavorites();
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const layout = usePreferences((s) => s.listLayout);
  const setLayout = usePreferences((s) => s.setListLayout);
  const columns = layout === 'grid' ? 2 : 1;
  const filterCount = countActiveFilters(query.filters);
  const chips = activeChips(query.filters);

  const open = useCallback((slug: string) => router.push(`/product/${slug}`), []);

  const chipLabel = (c: Chip): string => {
    switch (c.kind) {
      case 'size':
        return t(`size.${c.value}`);
      case 'color':
        return t(`catalog.colors.${c.value}`);
      case 'safety':
        return t(`catalog.safety.${c.value}`);
      case 'closure':
        return t(`catalog.closures.${c.value}`);
      case 'gender':
        return t(`catalog.genders.${c.value}`);
      case 'price':
        return t('catalog.priceRange', {
          min: formatMoney(c.min ?? 0),
          max: c.max === null ? '∞' : formatMoney(c.max),
        });
      case 'onSale':
        return t('catalog.onSale');
      case 'inStock':
        return t('catalog.inStock');
    }
  };

  const toolbar = (
    <View style={{ gap: theme.space[3], paddingBottom: theme.space[4] }}>
      {header}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.space[2],
          paddingHorizontal: theme.gutter,
        }}
      >
        <Text
          variant="caption"
          color="textSecondary"
          style={{ flex: 1 }}
          accessibilityLiveRegion="polite"
        >
          {list.isPending ? '' : t('catalog.productCount', { count: list.total })}
        </Text>
        <Button
          label={
            filterCount ? t('catalog.filterCount', { count: filterCount }) : t('catalog.filter')
          }
          icon={SlidersHorizontal}
          variant="secondary"
          size="sm"
          onPress={() => setFilterOpen(true)}
        />
        <Button
          label={t('catalog.sort')}
          icon={ArrowUpDown}
          variant="secondary"
          size="sm"
          accessibilityHint={t(`catalog.sortOptions.${query.sort}`)}
          onPress={() => setSortOpen(true)}
        />
        <IconButton
          icon={layout === 'grid' ? Rows3 : LayoutGrid}
          label={layout === 'grid' ? t('catalog.listView') : t('catalog.gridView')}
          onPress={() => setLayout(layout === 'grid' ? 'list' : 'grid')}
        />
      </View>
      {chips.length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: theme.space[2], paddingHorizontal: theme.gutter }}
        >
          {chips.map((c, i) => {
            const label = chipLabel(c);
            return (
              <FilterChip
                key={`${c.kind}-${i}`}
                label={label}
                mode="removable"
                accessibilityLabel={t('catalog.removeFilter', { label })}
                onPress={() => onQueryChange({ ...query, filters: removeChip(query.filters, c) })}
              />
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );

  const footer =
    list.items.length > 0 ? (
      <View style={{ alignItems: 'center', gap: theme.space[3], paddingVertical: theme.space[8] }}>
        <Text variant="caption" color="textSecondary">
          {t('catalog.shownOf', { shown: list.items.length, total: list.total })}
        </Text>
        {list.hasNextPage ? (
          <Button
            label={t('catalog.loadMore')}
            variant="secondary"
            loading={list.isFetchingNextPage}
            onPress={() => void list.fetchNextPage()}
          />
        ) : null}
      </View>
    ) : null;

  let body: ReactElement | null = null;
  if (list.isPending) body = <GridSkeleton columns={columns} />;
  else if (list.isError && !list.items.length)
    body = <StateView kind={online ? 'error' : 'offline'} onAction={() => void list.refetch()} />;
  else if (!list.items.length)
    body = emptyState ?? (
      <StateView
        kind="empty"
        title={t('catalog.emptyTitle')}
        body={filterCount ? t('catalog.emptyBody') : undefined}
        actionLabel={filterCount ? t('catalog.clearFilters') : undefined}
        onAction={
          filterCount ? () => onQueryChange({ ...query, filters: EMPTY_FILTERS }) : undefined
        }
      />
    );

  return (
    <>
      <FlashList
        key={columns} // sütun değişiminde düzen yeniden kurulur
        data={body ? [] : list.items}
        numColumns={columns}
        keyExtractor={(c) => c.id}
        ListHeaderComponent={
          <>
            {toolbar}
            {body}
          </>
        }
        ListFooterComponent={footer}
        contentContainerStyle={{
          paddingHorizontal: theme.gutter - theme.space[2],
          paddingBottom: theme.space[8],
        }}
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: theme.space[2], paddingBottom: theme.space[6] }}>
            <ProductCard
              card={item}
              layout={columns === 2 ? 'grid' : 'list'}
              isFavorite={isFavorite(item.id)}
              onToggleFavorite={toggle}
              onPress={open}
            />
          </View>
        )}
        refreshControl={
          <RefreshControl
            refreshing={list.isRefetching && !list.isFetchingNextPage}
            onRefresh={() => void list.refetch()}
            tintColor={theme.colors.primaryStrong}
            colors={[theme.colors.primaryStrong]}
          />
        }
      />
      <FilterSheet
        visible={filterOpen}
        onClose={() => setFilterOpen(false)}
        query={query}
        onApply={(filters) => onQueryChange({ ...query, filters })}
      />
      <SortSheet
        visible={sortOpen}
        onClose={() => setSortOpen(false)}
        value={query.sort}
        onChange={(sort) => onQueryChange({ ...query, sort })}
      />
    </>
  );
}
