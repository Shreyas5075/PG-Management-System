import type { Page } from '@/core/api/envelope';
import type { Property, PropertySummary } from '../models/Property';
import type { PropertySearchQuery } from '../models/PropertySearch';

/**
 * The contract a ViewModel programs against. Defined as an interface so
 * viewmodels can be unit-tested against InMemoryPropertyRepository without a
 * network, a database, or a mocking library.
 *
 * Every method either resolves with a domain model or rejects with an AppError.
 * No method returns a status code, a DB row, or null-for-error.
 */
export interface PropertyRepository {
  search(query: PropertySearchQuery, signal?: AbortSignal): Promise<Page<PropertySummary>>;
  getById(id: string, signal?: AbortSignal): Promise<Property>;
  /** Owner-scoped list. RLS, not this method, is what enforces ownership. */
  listByOwner(ownerId: string, signal?: AbortSignal): Promise<PropertySummary[]>;
}
