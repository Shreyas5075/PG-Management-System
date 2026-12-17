import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeRepositories, RepositoryProvider, type Repositories } from '@/core/di';
import { AppError, ErrorCode } from '@/core/errors';
import { InMemoryPropertyRepository } from '../repositories/InMemoryPropertyRepository';
import { SEED_AMENITIES, SEED_PROPERTIES, SEED_REVIEWS } from '../repositories/seedProperties';
import { usePgPortalViewModel } from './usePgPortalViewModel';

const replaceMock = vi.fn();
let currentSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => currentSearchParams,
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

describe('usePgPortalViewModel', () => {
  beforeEach(() => {
    replaceMock.mockReset();
    currentSearchParams = new URLSearchParams();
  });

  it('loads flagship Balewadi Boys Wing with rooms, free beds, and branches', async () => {
    const repo = new InMemoryPropertyRepository(SEED_PROPERTIES, SEED_AMENITIES, SEED_REVIEWS);
    const { result } = renderHook(() => usePgPortalViewModel(), {
      wrapper: makeWrapper(createFakeRepositories({ properties: repo })),
    });

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    expect(result.current.branches).toHaveLength(3);
    expect(result.current.detail?.title).toContain('Balewadi High Street');
    expect(result.current.detail?.availableBeds).toBe(5);
    expect(result.current.filteredRooms).toHaveLength(4);
    expect(result.current.roomFilters.map((f) => f.label)).toEqual([
      'All Rooms',
      'Free Beds Only',
      'AC Rooms',
      'Single Sharing',
      'Double Sharing',
      'Triple Sharing',
    ]);
  });

  it('filters room availability board by sharing type and AC and resets cleanly', async () => {
    const repo = new InMemoryPropertyRepository(SEED_PROPERTIES, SEED_AMENITIES, SEED_REVIEWS);
    const { result } = renderHook(() => usePgPortalViewModel(), {
      wrapper: makeWrapper(createFakeRepositories({ properties: repo })),
    });

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    act(() => {
      result.current.selectRoomFilter('ac');
    });
    expect(result.current.filteredRooms).toHaveLength(2);
    expect(result.current.hasActiveRoomFilter).toBe(true);

    act(() => {
      result.current.selectRoomFilter('triple');
    });
    expect(result.current.filteredRooms).toHaveLength(1);
    expect(result.current.filteredRooms[0]?.roomNumberLabel).toBe('Room 202');

    act(() => {
      result.current.resetRoomFilter();
    });
    expect(result.current.filteredRooms).toHaveLength(4);
    expect(result.current.hasActiveRoomFilter).toBe(false);
  });

  it('updates URL query when switching SSSK-PG wings and surfaces errors with retry', async () => {
    const repo = new InMemoryPropertyRepository(SEED_PROPERTIES, SEED_AMENITIES, SEED_REVIEWS);
    vi.spyOn(repo, 'getBySlug').mockRejectedValueOnce(new AppError(ErrorCode.TIMEOUT));

    const { result } = renderHook(() => usePgPortalViewModel(), {
      wrapper: makeWrapper(createFakeRepositories({ properties: repo })),
    });

    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });
    expect(result.current.errorMessageKey).toBe('errors.TIMEOUT');

    act(() => {
      result.current.retry();
    });

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    act(() => {
      result.current.selectBranch('shree-swami-samarth-krupa-girls-wing-balewadi');
    });
    expect(replaceMock).toHaveBeenCalledWith(
      '/?wing=shree-swami-samarth-krupa-girls-wing-balewadi',
      { scroll: false },
    );
  });
});
