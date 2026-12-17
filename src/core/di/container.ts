import type { AppSupabaseClient } from '@/core/api/supabase/types';
import { InMemoryPropertyRepository } from '@/features/properties/repositories/InMemoryPropertyRepository';
import type { PropertyRepository } from '@/features/properties/repositories/PropertyRepository';
import { SupabasePropertyRepository } from '@/features/properties/repositories/SupabasePropertyRepository';

/**
 * The set of repositories a ViewModel may ask for.
 *
 * Adding an aggregate means adding a field here, wiring it in both factories,
 * and nothing else — no ViewModel imports a concrete class.
 */
export interface Repositories {
  properties: PropertyRepository;
  // Milestone 3: auth
  // Milestone 5: owner
  // Milestone 6: bookings
  // Milestone 7: payments
  // Milestone 8: reviews, favourites, enquiries
  // Milestone 9: admin
}

/** Production wiring. Called once per client instance and once per SSR request. */
export function createRepositories(supabase: AppSupabaseClient): Repositories {
  return {
    properties: new SupabasePropertyRepository(supabase),
  };
}

/**
 * Test wiring. `overrides` lets a test replace one repository with a stub while
 * the rest stay functional, so a ViewModel test does not have to construct
 * every dependency it never touches.
 */
export function createFakeRepositories(overrides: Partial<Repositories> = {}): Repositories {
  return {
    properties: new InMemoryPropertyRepository(),
    ...overrides,
  };
}
