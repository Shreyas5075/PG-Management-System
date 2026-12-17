'use client';

import type { Route } from 'next';
import { useQuery } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import { useRepositories } from '@/core/di';
import { toAppError } from '@/core/errors';
import { t } from '@/core/i18n';
import type { Amenity, Property, PropertySummary } from '../models/Property';
import {
  toBranchTabViewModels,
  toPropertyDetailViewModel,
  type BranchTabViewModel,
  type PropertyDetailViewModel,
  type RoomViewModel,
} from './presenters';

export type RoomAvailabilityFilter = 'all' | 'available' | 'ac' | 'single' | 'double' | 'triple';

export interface RoomFilterOption {
  key: RoomAvailabilityFilter;
  label: string;
  isActive: boolean;
}

export interface PgPortalViewModelResult {
  status: 'loading' | 'empty' | 'error' | 'success';
  activeSlug: string;
  branches: BranchTabViewModel[];
  detail: PropertyDetailViewModel | null;
  filteredRooms: RoomViewModel[];
  roomsCountLabel: string;
  roomFilters: RoomFilterOption[];
  hasActiveRoomFilter: boolean;
  isSwitchingBranch: boolean;
  errorMessageKey: string | null;
  selectBranch: (slug: string) => void;
  selectRoomFilter: (filter: RoomAvailabilityFilter) => void;
  resetRoomFilter: () => void;
  retry: () => void;
}

const ROOM_FILTER_KEYS: RoomAvailabilityFilter[] = [
  'all',
  'available',
  'ac',
  'single',
  'double',
  'triple',
];

export interface PgPortalInitialData {
  initialSlug: string;
  initialProperty: Property;
  initialBranches: PropertySummary[];
  initialAmenities: Amenity[];
}

export function usePgPortalViewModel(initial?: PgPortalInitialData): PgPortalViewModelResult {
  const { properties } = useRepositories();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const trimmedWing = searchParams.get('wing')?.trim();
  const urlSlug = trimmedWing !== undefined && trimmedWing.length > 0 ? trimmedWing : undefined;
  const [fallbackSlug, setFallbackSlug] = useState<string>(
    initial?.initialSlug ?? 'shree-swami-samarth-krupa-boys-pg-balewadi',
  );
  const activeSlug = urlSlug ?? fallbackSlug;

  const [roomFilter, setRoomFilter] = useState<RoomAvailabilityFilter>('all');

  const branchesQuery = useQuery({
    queryKey: ['sssk', 'branches'],
    queryFn: ({ signal }) => properties.listBranches(signal),
    initialData: initial?.initialBranches,
    staleTime: 5 * 60_000,
  });

  const amenitiesQuery = useQuery({
    queryKey: ['amenities'],
    queryFn: ({ signal }) => properties.listAmenities(signal),
    initialData: initial?.initialAmenities,
    staleTime: 10 * 60_000,
  });

  const detailQuery = useQuery({
    queryKey: ['sssk', 'wing', activeSlug],
    queryFn: ({ signal }) => properties.getBySlug(activeSlug, signal),
    initialData: initial?.initialSlug === activeSlug ? initial.initialProperty : undefined,
    staleTime: 3 * 60_000,
  });

  const selectBranch = useCallback(
    (slug: string) => {
      setFallbackSlug(slug);
      setRoomFilter('all');
      const next = new URLSearchParams(searchParams.toString());
      next.set('wing', slug);
      router.replace(`${pathname}?${next.toString()}` as Route, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const selectRoomFilter = useCallback((nextFilter: RoomAvailabilityFilter) => {
    setRoomFilter(nextFilter);
  }, []);

  const resetRoomFilter = useCallback(() => {
    setRoomFilter('all');
  }, []);

  const retry = useCallback(() => {
    void branchesQuery.refetch();
    void detailQuery.refetch();
  }, [branchesQuery, detailQuery]);

  const branches = useMemo(
    () => toBranchTabViewModels(branchesQuery.data ?? []),
    [branchesQuery.data],
  );

  const detail = useMemo(() => {
    if (!detailQuery.data) return null;
    return toPropertyDetailViewModel(detailQuery.data, amenitiesQuery.data ?? []);
  }, [amenitiesQuery.data, detailQuery.data]);

  const filteredRooms = useMemo(() => {
    if (!detail) return [];
    return detail.rooms.filter((room) => {
      switch (roomFilter) {
        case 'available':
          return room.hasAvailableBeds;
        case 'ac':
          return room.hasAc;
        case 'single':
        case 'double':
        case 'triple':
          return room.roomType === roomFilter;
        case 'all':
        default:
          return true;
      }
    });
  }, [detail, roomFilter]);

  const roomFilters: RoomFilterOption[] = useMemo(
    () =>
      ROOM_FILTER_KEYS.map((key) => ({
        key,
        label: t(`portal.filters.${key}`),
        isActive: roomFilter === key,
      })),
    [roomFilter],
  );

  const roomsCountLabel =
    filteredRooms.length === 1
      ? t('portal.roomsCountSingle')
      : t('portal.roomsCount', { count: filteredRooms.length });

  const isLoading = detailQuery.isLoading && !detail;
  const errorMessageKey = detailQuery.isError ? toAppError(detailQuery.error).messageKey : null;

  let status: PgPortalViewModelResult['status'] = 'success';
  if (isLoading) {
    status = 'loading';
  } else if (detailQuery.isError && !detail) {
    status = 'error';
  } else if (!detail || detail.rooms.length === 0) {
    status = 'empty';
  }

  return {
    status,
    activeSlug,
    branches,
    detail,
    filteredRooms,
    roomsCountLabel,
    roomFilters,
    hasActiveRoomFilter: roomFilter !== 'all',
    isSwitchingBranch: detailQuery.isFetching && Boolean(detail),
    errorMessageKey,
    selectBranch,
    selectRoomFilter,
    resetRoomFilter,
    retry,
  };
}
