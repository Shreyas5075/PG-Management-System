'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { RepositoryProvider } from '@/core/di';
import { AppError, isRetryable } from '@/core/errors';

/**
 * One QueryClient per browser session, created in state so it is not shared
 * across SSR requests.
 *
 * Retry policy is derived from the error taxonomy rather than a retry count:
 * BOOKING_NO_BEDS_AVAILABLE will never succeed on retry, TIMEOUT might.
 */
export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Per-resource staleTime is set at each query (Section 8): long for
            // listings, zero for booking status. This is only the floor.
            staleTime: 30_000,
            retry: (attempt, error) => attempt < 2 && AppError.is(error) && isRetryable(error.code),
            refetchOnWindowFocus: false,
          },
          mutations: { retry: false },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <RepositoryProvider>{children}</RepositoryProvider>
    </QueryClientProvider>
  );
}
