import { parseCatalogParams, serializeCatalogParams, type CatalogQuery } from '@tuny/domain';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo } from 'react';

const PARAM_KEYS = [
  'category',
  'collection',
  'q',
  'sizes',
  'colors',
  'safety',
  'closures',
  'genders',
  'min',
  'max',
  'sale',
  'stock',
  'sort',
] as const;

/**
 * Filtre/sıralama durumunu URL parametresinde tutar: derin bağlantı çalışır, geri dönüldüğünde
 * seçimler korunur (spec §5.3). Geçersiz parametreler domain katmanında atılır.
 *
 * @param fixed Ekranın kendisinin belirlediği alanlar (ör. /category/[slug] için categorySlug).
 */
export function useCatalogQuery(
  fixed: Partial<Pick<CatalogQuery, 'categorySlug' | 'collectionSlug' | 'q'>>,
) {
  const params = useLocalSearchParams<Record<string, string>>();

  const query = useMemo<CatalogQuery>(() => {
    const parsed = parseCatalogParams(params);
    return { ...parsed, ...fixed };
    // fixed nesnesi her render'da yeni olabilir; içerdiği değerler bağımlılıktır.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, fixed.categorySlug, fixed.collectionSlug, fixed.q]);

  const setQuery = useCallback(
    (next: CatalogQuery) => {
      const serialized = serializeCatalogParams(next);
      // Kaldırılan filtreler URL'den de silinsin: tüm anahtarlar önce temizlenir.
      const cleared = Object.fromEntries(PARAM_KEYS.map((k) => [k, undefined])) as Record<
        string,
        string | undefined
      >;
      // Ekranın sabit alanları yol parametresidir; sorgu dizgesine yazılmaz.
      if (fixed.categorySlug !== undefined) delete serialized.category;
      if (fixed.collectionSlug !== undefined) delete serialized.collection;
      if (fixed.q !== undefined) delete serialized.q;
      router.setParams({ ...cleared, ...serialized });
    },
    [fixed.categorySlug, fixed.collectionSlug, fixed.q],
  );

  return [query, setQuery] as const;
}
