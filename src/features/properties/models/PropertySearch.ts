import type { GenderPolicy, RoomType } from './Property';

/** Sort modes. Each needs its own keyset cursor shape — see ADR 0004. */
export type PropertySort = 'relevance' | 'rent_asc' | 'rent_desc' | 'distance' | 'rating_desc';

export interface PropertySearchFilters {
  query?: string;
  city?: string;
  locality?: string;
  minRent?: number;
  maxRent?: number;
  gender?: GenderPolicy;
  roomTypes?: RoomType[];
  /** Amenity codes, ANDed. */
  amenities?: string[];
  origin?: { lat: number; lng: number; radiusKm: number };
  sort?: PropertySort;
}

export interface PropertySearchQuery extends PropertySearchFilters {
  cursor?: string | null;
  limit?: number;
}
