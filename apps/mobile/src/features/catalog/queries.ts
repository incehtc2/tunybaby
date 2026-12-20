import type { CatalogQuery, SortKey } from '@tuny/domain';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import {
  countProducts,
  fetchBanners,
  fetchCardsByIds,
  fetchCardsSorted,
  fetchCategories,
  fetchCompleteTheLook,
  fetchCollections,
  fetchPopularSearches,
  fetchProductCards,
  fetchSuggestions,
  PAGE_SIZE,
} from './api';
import { buildCategoryTree } from './types';

/** Sorgu anahtarları tek yerde: önbellek geçersizleştirme tutarlı kalır. */
export const catalogKeys = {
  all: ['catalog'] as const,
  list: (q: CatalogQuery) => ['catalog', 'list', q] as const,
  count: (q: CatalogQuery) => ['catalog', 'count', q] as const,
  byIds: (ids: readonly string[]) => ['catalog', 'byIds', ids] as const,
  sorted: (sort: SortKey, limit: number) => ['catalog', 'sorted', sort, limit] as const,
  categories: ['catalog', 'categories'] as const,
  banners: ['catalog', 'banners'] as const,
  collections: ['catalog', 'collections'] as const,
  suggestions: (q: string) => ['catalog', 'suggestions', q] as const,
  popular: ['catalog', 'popular'] as const,
};

/** Sayfalı ürün listesi (spec §5.3: sonsuz kaydırma yerine "daha fazla" düğmesi). */
export function useProductList(query: CatalogQuery) {
  const q = useInfiniteQuery({
    queryKey: catalogKeys.list(query),
    queryFn: ({ pageParam }) => fetchProductCards(query, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) =>
      (last.page + 1) * PAGE_SIZE < last.total ? last.page + 1 : undefined,
    placeholderData: keepPreviousData,
  });
  const items = useMemo(() => q.data?.pages.flatMap((p) => p.items) ?? [], [q.data]);
  const total = q.data?.pages[0]?.total ?? 0;
  return { ...q, items, total };
}

export function useProductCount(query: CatalogQuery, enabled: boolean) {
  return useQuery({
    queryKey: catalogKeys.count(query),
    queryFn: () => countProducts(query),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

export function useCardsByIds(ids: readonly string[]) {
  return useQuery({
    queryKey: catalogKeys.byIds(ids),
    queryFn: () => fetchCardsByIds(ids),
    enabled: ids.length > 0,
    placeholderData: keepPreviousData,
  });
}

export function useSortedCards(sort: SortKey, limit = 10) {
  return useQuery({
    queryKey: catalogKeys.sorted(sort, limit),
    queryFn: () => fetchCardsSorted(sort, limit),
  });
}

export function useCategories() {
  const q = useQuery({
    queryKey: catalogKeys.categories,
    queryFn: fetchCategories,
    staleTime: 30 * 60_000, // kategori ağacı nadiren değişir
  });
  const tree = useMemo(() => buildCategoryTree(q.data ?? []), [q.data]);
  return { ...q, tree };
}

export function useBanners() {
  return useQuery({ queryKey: catalogKeys.banners, queryFn: fetchBanners });
}

export function useCollections() {
  return useQuery({ queryKey: catalogKeys.collections, queryFn: fetchCollections });
}

export function useSuggestions(q: string) {
  const trimmed = q.trim();
  return useQuery({
    queryKey: catalogKeys.suggestions(trimmed),
    queryFn: () => fetchSuggestions(trimmed),
    enabled: trimmed.length >= 2,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });
}

export function usePopularSearches() {
  return useQuery({
    queryKey: catalogKeys.popular,
    queryFn: fetchPopularSearches,
    staleTime: 60 * 60_000,
  });
}

export function useCompleteTheLook(
  productId: string | undefined,
  artKind: string,
  gender: 'girl' | 'boy' | 'unisex',
) {
  return useQuery({
    queryKey: ['catalog', 'look', productId, artKind, gender] as const,
    queryFn: () => fetchCompleteTheLook(productId!, artKind, gender),
    enabled: !!productId,
  });
}
