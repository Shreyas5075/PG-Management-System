'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useRepositories } from '@/core/di';
import { AppError } from '@/core/errors';
import { t, tError } from '@/core/i18n';
import { toReviewViewModels, type ReviewItemViewModel } from './presenters';

export interface PropertyReviewsViewModelState {
  isLoading: boolean;
  isEmpty: boolean;
  isError: boolean;
  errorMessage: string | null;
  reviews: ReviewItemViewModel[];
  retry: () => void;
}

export function usePropertyReviewsViewModel(propertyId: string): PropertyReviewsViewModelState {
  const { properties } = useRepositories();

  const query = useQuery({
    queryKey: ['properties', 'reviews', propertyId],
    queryFn: ({ signal }) => properties.listReviews(propertyId, signal),
    staleTime: 60_000,
  });

  const reviews = useMemo(() => toReviewViewModels(query.data ?? []), [query.data]);

  return {
    isLoading: query.isPending,
    isEmpty: !query.isPending && !query.isError && reviews.length === 0,
    isError: query.isError,
    errorMessage: query.isError
      ? AppError.is(query.error)
        ? tError(query.error.messageKey)
        : t('property.reviews.errorBody')
      : null,
    reviews,
    retry: () => {
      void query.refetch();
    },
  };
}
