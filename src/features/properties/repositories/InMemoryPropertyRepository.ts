import type { Page } from '@/core/api/envelope';
import { AppError } from '@/core/errors';
import type { Property, PropertySummary } from '../models/Property';
import type { PropertySearchQuery } from '../models/PropertySearch';
import type { PropertyRepository } from './PropertyRepository';

/**
 * Test double. Lives in src/ rather than a test folder because ViewModel tests,
 * Storybook stories and the local `?fixtures=1` dev mode all use it.
 *
 * It implements the same interface, so if the contract changes, this fails to
 * compile — which is the point.
 */
export class InMemoryPropertyRepository implements PropertyRepository {
  constructor(private properties: Property[] = []) {}

  seed(properties: Property[]): void {
    this.properties = properties;
  }

  search(query: PropertySearchQuery): Promise<Page<PropertySummary>> {
    const limit = query.limit ?? 20;
    const matches = this.properties.filter((property) => {
      if (query.city && property.city !== query.city) return false;
      if (query.gender && property.genderPolicy !== query.gender) return false;
      if (query.minRent !== undefined && property.startingRent < query.minRent) return false;
      if (query.maxRent !== undefined && property.startingRent > query.maxRent) return false;
      return true;
    });

    const start = query.cursor ? Number.parseInt(query.cursor, 10) : 0;
    const window = matches.slice(start, start + limit);
    const nextIndex = start + window.length;

    return Promise.resolve({
      items: window,
      nextCursor: nextIndex < matches.length ? String(nextIndex) : null,
      hasMore: nextIndex < matches.length,
    });
  }

  getById(id: string): Promise<Property> {
    const found = this.properties.find((property) => property.id === id);
    return found ? Promise.resolve(found) : Promise.reject(AppError.notFound('Property', id));
  }

  listByOwner(ownerId: string): Promise<PropertySummary[]> {
    return Promise.resolve(this.properties.filter((property) => property.ownerId === ownerId));
  }
}
