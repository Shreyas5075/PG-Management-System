import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeRepositories, RepositoryProvider, type Repositories } from '@/core/di';
import { AppError, ErrorCode } from '@/core/errors';
import { InMemoryPropertyRepository } from '../repositories/InMemoryPropertyRepository';
import { SEED_AMENITIES, SEED_PROPERTIES, SEED_REVIEWS } from '../repositories/seedProperties';
import { usePropertySearchViewModel } from './usePropertySearchViewModel';

const replaceMock = vi.fn();
let currentSearchParams = '';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(currentSearchParams),
}));

function makeWrapper(repositories: Repositories) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <RepositoryProvider repositories={repositories}>{children}</RepositoryProvider>
      </QueryClientProvider>
    );
  };
}

describe('usePropertySearchViewModel', () => {
  beforeEach(() => {
    replaceMock.mockReset();
    currentSearchParams = '';
  });

  it('loads first page and appends next keyset page without duplicates', async () => {
    const template = SEED_PROPERTIES[0]!;
    const manyWings = Array.from({ length: 8 }, (_, index) => ({
      ...template,
      id: `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa1${index}`,
      slug: `sssk-wing-${index + 1}`,
      createdAt: `2026-10-0${index + 1}T10:00:00.000Z`,
    }));
    const repo = new InMemoryPropertyRepository(manyWings, SEED_AMENITIES, SEED_REVIEWS);
    const { result } = renderHook(() => usePropertySearchViewModel(), {
      wrapper: makeWrapper(createFakeRepositories({ properties: repo })),
    });

    await waitFor(() => {
      expect(result.current.isLoadingFirstPage).toBe(false);
    });

    expect(result.current.items).toHaveLength(6);
    expect(result.current.hasMore).toBe(true);

    act(() => {
      result.current.loadMore();
    });

    await waitFor(() => {
      expect(result.current.items).toHaveLength(8);
    });

    expect(result.current.hasMore).toBe(false);
  });

  it('surfaces empty state with narrowest filter callout when no properties match', async () => {
    const repo = new InMemoryPropertyRepository(SEED_PROPERTIES, SEED_AMENITIES, SEED_REVIEWS);
    const { result } = renderHook(() => usePropertySearchViewModel(), {
      wrapper: makeWrapper(createFakeRepositories({ properties: repo })),
    });

    await waitFor(() => {
      expect(result.current.isLoadingFirstPage).toBe(false);
    });

    act(() => {
      result.current.setMaxRent('2000');
    });

    await waitFor(() => {
      expect(result.current.isEmpty).toBe(true);
    });

    expect(result.current.mostRestrictiveFilter?.label).toBe('Max rent');

    act(() => {
      result.current.mostRestrictiveFilter?.clear();
    });

    await waitFor(() => {
      expect(result.current.items.length).toBeGreaterThan(0);
    });
  });

  it('surfaces translated AppError copy on repository failure and keeps retry working', async () => {
    const repo = new InMemoryPropertyRepository(SEED_PROPERTIES, SEED_AMENITIES, SEED_REVIEWS);
    const searchSpy = vi
      .spyOn(repo, 'search')
      .mockRejectedValueOnce(new AppError(ErrorCode.NETWORK_UNAVAILABLE));

    const { result } = renderHook(() => usePropertySearchViewModel(), {
      wrapper: makeWrapper(createFakeRepositories({ properties: repo })),
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(result.current.errorMessage).toContain('Network connection lost');
    expect(searchSpy).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.retry();
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(false);
      expect(result.current.items).toHaveLength(3);
    });
  });

  it('silently resets to page 1 on INVALID_CURSOR without showing an error', async () => {
    const template = SEED_PROPERTIES[0]!;
    const manyWings = Array.from({ length: 8 }, (_, index) => ({
      ...template,
      id: `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa2${index}`,
      slug: `sssk-wing-cursor-${index + 1}`,
      createdAt: `2026-10-0${index + 1}T10:00:00.000Z`,
    }));
    const repo = new InMemoryPropertyRepository(manyWings, SEED_AMENITIES, SEED_REVIEWS);
    const searchSpy = vi.spyOn(repo, 'search');
    const firstPage = await repo.search({ limit: 6 });

    searchSpy
      .mockResolvedValueOnce(firstPage)
      .mockRejectedValueOnce(new AppError(ErrorCode.INVALID_CURSOR));

    const { result } = renderHook(() => usePropertySearchViewModel(), {
      wrapper: makeWrapper(createFakeRepositories({ properties: repo })),
    });

    await waitFor(() => {
      expect(result.current.items).toHaveLength(6);
    });

    act(() => {
      result.current.loadMore();
    });

    await waitFor(() => {
      expect(result.current.isLoadingNextPage).toBe(false);
    });

    expect(result.current.isError).toBe(false);
  });

  it('debounces text search input by 300ms', async () => {
    const repo = new InMemoryPropertyRepository(SEED_PROPERTIES, SEED_AMENITIES, SEED_REVIEWS);
    const searchSpy = vi.spyOn(repo, 'search');

    const { result } = renderHook(() => usePropertySearchViewModel(), {
      wrapper: makeWrapper(createFakeRepositories({ properties: repo })),
    });

    await waitFor(() => {
      expect(result.current.isLoadingFirstPage).toBe(false);
    });

    const initialCalls = searchSpy.mock.calls.length;

    act(() => {
      result.current.setQueryText('Bale');
      result.current.setQueryText('Balewadi');
    });

    await waitFor(() => {
      expect(result.current.items).toHaveLength(2);
    });

    expect(
      result.current.items.some(
        (item) => item.slug === 'shree-swami-samarth-krupa-boys-pg-balewadi',
      ),
    ).toBe(true);
    expect(searchSpy.mock.calls.length - initialCalls).toBe(1);
  });

  it('applies city, locality, minRent, gender, roomType, amenity, sort, and clearAllFilters', async () => {
    currentSearchParams = 'sort=invalid_sort&city=Pune';
    const repo = new InMemoryPropertyRepository(SEED_PROPERTIES, SEED_AMENITIES, SEED_REVIEWS);

    const { result } = renderHook(() => usePropertySearchViewModel(), {
      wrapper: makeWrapper(createFakeRepositories({ properties: repo })),
    });

    await waitFor(() => {
      expect(result.current.isLoadingFirstPage).toBe(false);
    });

    expect(result.current.droppedInvalidParamsNotice).toContain('invalid filters');

    act(() => {
      result.current.setCity('Pune');
      result.current.setLocalityText('Balewadi');
      result.current.setMinRent('8000');
      result.current.setGender('male');
      result.current.toggleRoomType('triple');
      result.current.toggleAmenity('wifi');
      result.current.setSort('rent_asc');
      result.current.setViewMode('map');
    });

    await waitFor(() => {
      expect(result.current.items).toHaveLength(1);
    });

    expect(result.current.viewMode).toBe('map');

    act(() => {
      result.current.toggleRoomType('triple');
      result.current.toggleAmenity('wifi');
      result.current.clearAllFilters();
    });

    await waitFor(() => {
      expect(result.current.items).toHaveLength(3);
    });
  });
});
