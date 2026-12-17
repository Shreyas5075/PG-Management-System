'use client';

import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { Route } from 'next';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRepositories } from '@/core/di';
import { AppError, ErrorCode } from '@/core/errors';
import { t, tError } from '@/core/i18n';
import type { GenderPolicy, RoomType } from '../models/Property';
import type { PropertySearchFilters, PropertySort } from '../models/PropertySearch';
import { parseSearchParamsToFilters } from '../schemas/propertySearchSchema';
import {
  identifyMostRestrictiveFilter,
  toPropertyCardViewModel,
  type PropertyCardViewModel,
} from './presenters';

const PAGE_LIMIT = 6;
const SEARCH_STALE_TIME_MS = 5 * 60_000;
const DEBOUNCE_MS = 300;

export interface PropertySearchViewModelState {
  queryText: string;
  localityText: string;
  filters: PropertySearchFilters;
  items: PropertyCardViewModel[];
  amenitiesCatalog: { code: string; label: string }[];
  viewMode: 'list' | 'map';
  selectedPropertyId: string | null;
  droppedInvalidParamsNotice: string | null;
  isLoadingFirstPage: boolean;
  isLoadingNextPage: boolean;
  isEmpty: boolean;
  isError: boolean;
  errorMessage: string | null;
  hasMore: boolean;
  resultsCountLabel: string;
  mostRestrictiveFilter: { label: string; clear: () => void } | null;
  setQueryText: (value: string) => void;
  setLocalityText: (value: string) => void;
  setCity: (city: string | undefined) => void;
  setMinRent: (value: string) => void;
  setMaxRent: (value: string) => void;
  setGender: (gender: GenderPolicy | undefined) => void;
  toggleRoomType: (roomType: RoomType) => void;
  toggleAmenity: (code: string) => void;
  setSort: (sort: PropertySort) => void;
  setViewMode: (mode: 'list' | 'map') => void;
  setSelectedPropertyId: (id: string | null) => void;
  clearAllFilters: () => void;
  loadMore: () => void;
  retry: () => void;
}

function filtersToQueryString(filters: PropertySearchFilters): string {
  const params = new URLSearchParams();
  if (filters.query) params.set('q', filters.query);
  if (filters.city) params.set('city', filters.city);
  if (filters.locality) params.set('locality', filters.locality);
  if (filters.minRent !== undefined) params.set('minRent', String(filters.minRent));
  if (filters.maxRent !== undefined) params.set('maxRent', String(filters.maxRent));
  if (filters.gender) params.set('gender', filters.gender);
  if (filters.roomTypes && filters.roomTypes.length > 0) {
    params.set('roomTypes', filters.roomTypes.join(','));
  }
  if (filters.amenities && filters.amenities.length > 0) {
    params.set('amenities', filters.amenities.join(','));
  }
  if (filters.sort && filters.sort !== 'relevance') params.set('sort', filters.sort);
  return params.toString();
}

export function usePropertySearchViewModel(): PropertySearchViewModelState {
  const { properties } = useRepositories();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const initialParsed = useMemo(
    () => parseSearchParamsToFilters(new URLSearchParams(searchParams.toString())),
    // Only evaluate initial URL state on mount or external URL navigation.
    [searchParams],
  );

  const [filters, setFilters] = useState<PropertySearchFilters>(initialParsed.filters);
  const [queryText, setQueryTextState] = useState<string>(initialParsed.filters.query ?? '');
  const [localityText, setLocalityTextState] = useState<string>(
    initialParsed.filters.locality ?? '',
  );
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);
  const [droppedInvalid] = useState<boolean>(initialParsed.droppedInvalid);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstUrlSync = useRef(true);

  const syncUrl = useCallback(
    (nextFilters: PropertySearchFilters) => {
      const qs = filtersToQueryString(nextFilters);
      const target = qs ? `${pathname}?${qs}` : pathname;
      router.replace(target as Route, { scroll: false });
    },
    [pathname, router],
  );

  useEffect(() => {
    if (isFirstUrlSync.current) {
      isFirstUrlSync.current = false;
      return;
    }
    syncUrl(filters);
  }, [filters, syncUrl]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const scheduleTextFilterUpdate = useCallback((nextQuery: string, nextLocality: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setFilters((prev) => ({
        ...prev,
        query: nextQuery.trim() || undefined,
        locality: nextLocality.trim() || undefined,
      }));
    }, DEBOUNCE_MS);
  }, []);

  const setQueryText = useCallback(
    (value: string) => {
      setQueryTextState(value);
      scheduleTextFilterUpdate(value, localityText);
    },
    [localityText, scheduleTextFilterUpdate],
  );

  const setLocalityText = useCallback(
    (value: string) => {
      setLocalityTextState(value);
      scheduleTextFilterUpdate(queryText, value);
    },
    [queryText, scheduleTextFilterUpdate],
  );

  const setCity = useCallback((city: string | undefined) => {
    const normalized = city?.trim();
    setFilters((prev) => ({
      ...prev,
      city: normalized && normalized.length > 0 ? normalized : undefined,
    }));
  }, []);

  const setMinRent = useCallback((value: string) => {
    const num = value.trim() === '' ? undefined : Number.parseInt(value, 10);
    setFilters((prev) => ({
      ...prev,
      minRent: num !== undefined && Number.isFinite(num) && num >= 0 ? num : undefined,
    }));
  }, []);

  const setMaxRent = useCallback((value: string) => {
    const num = value.trim() === '' ? undefined : Number.parseInt(value, 10);
    setFilters((prev) => ({
      ...prev,
      maxRent: num !== undefined && Number.isFinite(num) && num >= 0 ? num : undefined,
    }));
  }, []);

  const setGender = useCallback((gender: GenderPolicy | undefined) => {
    setFilters((prev) => ({ ...prev, gender }));
  }, []);

  const toggleRoomType = useCallback((roomType: RoomType) => {
    setFilters((prev) => {
      const current = prev.roomTypes ?? [];
      const exists = current.includes(roomType);
      const next = exists ? current.filter((item) => item !== roomType) : [...current, roomType];
      return { ...prev, roomTypes: next.length > 0 ? next : undefined };
    });
  }, []);

  const toggleAmenity = useCallback((code: string) => {
    setFilters((prev) => {
      const current = prev.amenities ?? [];
      const exists = current.includes(code);
      const next = exists ? current.filter((item) => item !== code) : [...current, code];
      return { ...prev, amenities: next.length > 0 ? next : undefined };
    });
  }, []);

  const setSort = useCallback((sort: PropertySort) => {
    // Changing sort resets keyset pagination cleanly (ADR 0004).
    setFilters((prev) => ({ ...prev, sort }));
  }, []);

  const clearAllFilters = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setQueryTextState('');
    setLocalityTextState('');
    setFilters((prev) => (prev.sort ? { sort: prev.sort } : {}));
  }, []);

  const amenitiesQuery = useQuery({
    queryKey: ['properties', 'amenities'],
    queryFn: ({ signal }) => properties.listAmenities(signal),
    staleTime: Infinity,
  });

  const amenityLookup = useMemo(
    () => new Map((amenitiesQuery.data ?? []).map((item) => [item.code, item])),
    [amenitiesQuery.data],
  );

  const searchQueryKey = useMemo(() => ['properties', 'search', filters] as const, [filters]);

  const infiniteQuery = useInfiniteQuery({
    queryKey: searchQueryKey,
    initialPageParam: null as string | null,
    staleTime: SEARCH_STALE_TIME_MS,
    placeholderData: keepPreviousData,
    queryFn: async ({ pageParam, signal }) => {
      try {
        return await properties.search(
          {
            ...filters,
            cursor: pageParam,
            limit: PAGE_LIMIT,
          },
          signal,
        );
      } catch (err) {
        if (AppError.is(err) && err.code === ErrorCode.INVALID_CURSOR && pageParam !== null) {
          // Doc 02: corrupt or stale cursor resets silently to page 1.
          return properties.search({ ...filters, cursor: null, limit: PAGE_LIMIT }, signal);
        }
        throw err;
      }
    },
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.nextCursor : undefined),
  });

  useEffect(() => {
    if (AppError.is(infiniteQuery.error) && infiniteQuery.error.code === ErrorCode.INVALID_CURSOR) {
      void queryClient.resetQueries({ queryKey: searchQueryKey });
    }
  }, [infiniteQuery.error, queryClient, searchQueryKey]);

  const items = useMemo(() => {
    const pages = infiniteQuery.data?.pages ?? [];
    const seen = new Set<string>();
    const cards: PropertyCardViewModel[] = [];
    for (const page of pages) {
      for (const summary of page.items) {
        if (seen.has(summary.id)) continue;
        seen.add(summary.id);
        cards.push(toPropertyCardViewModel(summary, amenityLookup));
      }
    }
    return cards;
  }, [infiniteQuery.data, amenityLookup]);

  const isLoadingFirstPage = infiniteQuery.isPending && items.length === 0;
  const isLoadingNextPage = infiniteQuery.isFetchingNextPage;

  const isVisibleError =
    infiniteQuery.isError &&
    !(AppError.is(infiniteQuery.error) && infiniteQuery.error.code === ErrorCode.INVALID_CURSOR);

  const errorMessage = isVisibleError
    ? AppError.is(infiniteQuery.error)
      ? tError(infiniteQuery.error.messageKey)
      : t('errors.UNKNOWN')
    : null;

  const isEmpty = !isLoadingFirstPage && !isVisibleError && items.length === 0;

  const restrictiveCallout = useMemo(() => identifyMostRestrictiveFilter(filters), [filters]);

  const clearRestrictiveFilter = useCallback(() => {
    if (!restrictiveCallout) {
      clearAllFilters();
      return;
    }
    if (restrictiveCallout.key === 'query') setQueryTextState('');
    if (restrictiveCallout.key === 'locality') setLocalityTextState('');
    setFilters((prev) => ({
      ...prev,
      [restrictiveCallout.key]: undefined,
    }));
  }, [clearAllFilters, restrictiveCallout]);

  const resultsCountLabel =
    items.length === 1
      ? t('search.resultsCountSingle')
      : t('search.resultsCount', { count: items.length });

  return {
    queryText,
    localityText,
    filters,
    items,
    amenitiesCatalog: (amenitiesQuery.data ?? []).map((item) => ({
      code: item.code,
      label: t(item.labelKey),
    })),
    viewMode,
    selectedPropertyId,
    droppedInvalidParamsNotice: droppedInvalid ? t('search.invalidFilterNotice') : null,
    isLoadingFirstPage,
    isLoadingNextPage,
    isEmpty,
    isError: isVisibleError,
    errorMessage,
    hasMore: infiniteQuery.hasNextPage,
    resultsCountLabel,
    mostRestrictiveFilter: restrictiveCallout
      ? { label: restrictiveCallout.label, clear: clearRestrictiveFilter }
      : null,
    setQueryText,
    setLocalityText,
    setCity,
    setMinRent,
    setMaxRent,
    setGender,
    toggleRoomType,
    toggleAmenity,
    setSort,
    setViewMode,
    setSelectedPropertyId,
    clearAllFilters,
    loadMore: () => {
      if (infiniteQuery.hasNextPage && !infiniteQuery.isFetchingNextPage) {
        void infiniteQuery.fetchNextPage();
      }
    },
    retry: () => {
      void infiniteQuery.refetch();
    },
  };
}
