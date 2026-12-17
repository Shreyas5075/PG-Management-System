import type { AppSupabaseClient } from '@/core/api/supabase/types';
import type { Page } from '@/core/api/envelope';
import { AppError } from '@/core/errors';
import type { Property, PropertySummary } from '../models/Property';
import type { PropertySearchQuery } from '../models/PropertySearch';
import type { PropertyRepository } from './PropertyRepository';

/**
 * Milestone 4 implements these against the search edge function (list) and
 * PostgREST (detail). The class exists now so the DI container is wired end to
 * end and the import-boundary lint rules have a real file to police.
 */
export class SupabasePropertyRepository implements PropertyRepository {
  constructor(protected readonly supabase: AppSupabaseClient) {}

  search(_query: PropertySearchQuery, _signal?: AbortSignal): Promise<Page<PropertySummary>> {
    return Promise.reject(AppError.notImplemented('PropertyRepository.search'));
  }

  getById(_id: string, _signal?: AbortSignal): Promise<Property> {
    return Promise.reject(AppError.notImplemented('PropertyRepository.getById'));
  }

  listByOwner(_ownerId: string, _signal?: AbortSignal): Promise<PropertySummary[]> {
    return Promise.reject(AppError.notImplemented('PropertyRepository.listByOwner'));
  }
}
