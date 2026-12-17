import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { createFakeRepositories, RepositoryProvider, type Repositories } from '@/core/di';
import { AppError, ErrorCode } from '@/core/errors';
import { InMemoryPropertyRepository } from '../repositories/InMemoryPropertyRepository';
import { SEED_AMENITIES, SEED_PROPERTIES, SEED_REVIEWS } from '../repositories/seedProperties';
import { usePropertyReviewsViewModel } from './usePropertyReviewsViewModel';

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

describe('usePropertyReviewsViewModel', () => {
  it('loads reviews for a rated property', async () => {
    const repo = new InMemoryPropertyRepository(SEED_PROPERTIES, SEED_AMENITIES, SEED_REVIEWS);
    const { result } = renderHook(
      () => usePropertyReviewsViewModel('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01'),
      { wrapper: makeWrapper(createFakeRepositories({ properties: repo })) },
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.isEmpty).toBe(false);
    expect(result.current.reviews).toHaveLength(2);
  });

  it('returns empty state for an unrated property', async () => {
    const repo = new InMemoryPropertyRepository(SEED_PROPERTIES, SEED_AMENITIES, SEED_REVIEWS);
    const { result } = renderHook(
      () => usePropertyReviewsViewModel('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03'),
      { wrapper: makeWrapper(createFakeRepositories({ properties: repo })) },
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.isEmpty).toBe(true);
    expect(result.current.reviews).toEqual([]);
  });

  it('exposes mapped error message when reviews fail to load', async () => {
    const repo = new InMemoryPropertyRepository(SEED_PROPERTIES, SEED_AMENITIES, SEED_REVIEWS);
    vi.spyOn(repo, 'listReviews').mockRejectedValueOnce(new AppError(ErrorCode.TIMEOUT));

    const { result } = renderHook(
      () => usePropertyReviewsViewModel('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01'),
      { wrapper: makeWrapper(createFakeRepositories({ properties: repo })) },
    );

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(result.current.errorMessage).toContain('timed out');
  });
});
