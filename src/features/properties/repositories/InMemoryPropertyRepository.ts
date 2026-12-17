import type { Page } from '@/core/api/envelope';
import { AppError, ErrorCode, toAppError } from '@/core/errors';
import type { Amenity, Property, PropertyReview, PropertySummary } from '../models/Property';
import type { PropertySearchQuery, PropertySort } from '../models/PropertySearch';
import type { PropertyRepository } from './PropertyRepository';

interface EncodedCursor {
  sort: PropertySort;
  k: number;
  id: string;
  c?: number;
  ts?: string;
  lat?: number;
  lng?: number;
}

const DEFAULT_BALEWADI_ORIGIN = { lat: 18.5754, lng: 73.7676 };

function encodeCursor(payload: EncodedCursor): string {
  const json = JSON.stringify(payload);
  return btoa(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeCursor(token: string, expectedSort: PropertySort): EncodedCursor {
  try {
    const normalized = token.replace(/-/g, '+').replace(/_/g, '/');
    const pad = (4 - (normalized.length % 4)) % 4;
    const raw = atob(normalized + '='.repeat(pad));
    const parsed = JSON.parse(raw) as Partial<EncodedCursor>;
    if (
      parsed.sort !== expectedSort ||
      typeof parsed.id !== 'string' ||
      typeof parsed.k !== 'number' ||
      Number.isNaN(parsed.k)
    ) {
      throw new Error('Cursor mismatch');
    }
    if (expectedSort === 'distance' && (parsed.lat === undefined || parsed.lng === undefined)) {
      throw new Error('Missing origin in distance cursor');
    }
    return parsed as EncodedCursor;
  } catch {
    throw new AppError(ErrorCode.INVALID_CURSOR, { message: 'Invalid search cursor' });
  }
}

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const r = 6_371_000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function relevanceScore(property: Property, queryText?: string): number {
  if (!queryText) return 0;
  const needle = queryText.toLowerCase();
  let score = 0;
  if (property.title.toLowerCase().includes(needle)) score += 3;
  if (property.locality.toLowerCase().includes(needle)) score += 2;
  if (property.city.toLowerCase().includes(needle)) score += 1;
  if (property.description.toLowerCase().includes(needle)) score += 1;
  return score;
}

function toSummary(property: Property, distanceMeters: number | null = null): PropertySummary {
  return {
    id: property.id,
    slug: property.slug,
    branchLabel: property.branchLabel,
    isFlagship: property.isFlagship,
    title: property.title,
    city: property.city,
    locality: property.locality,
    genderPolicy: property.genderPolicy,
    location: property.location,
    startingRent: property.startingRent,
    availableBeds: property.availableBeds,
    totalBeds: property.totalBeds,
    coverImagePath: property.coverImagePath,
    coverImageUrl: property.coverImageUrl,
    amenityCodes: property.amenityCodes,
    averageRating: property.averageRating,
    reviewCount: property.reviewCount,
    distanceMeters,
  };
}

/**
 * In-memory twin of SupabasePropertyRepository. Lives in src/ so ViewModel tests,
 * NEXT_PUBLIC_DATA_DRIVER=fake dev mode, and CI stay contract-locked.
 */
export class InMemoryPropertyRepository implements PropertyRepository {
  constructor(
    private properties: Property[] = [],
    private amenities: Amenity[] = [],
    private reviews: PropertyReview[] = [],
  ) {}

  seed(properties: Property[], amenities: Amenity[] = [], reviews: PropertyReview[] = []): void {
    this.properties = properties;
    if (amenities.length > 0) this.amenities = amenities;
    if (reviews.length > 0) this.reviews = reviews;
  }

  search(query: PropertySearchQuery, signal?: AbortSignal): Promise<Page<PropertySummary>> {
    if (signal?.aborted) {
      return Promise.reject(new AppError(ErrorCode.TIMEOUT, { message: 'Request aborted' }));
    }

    const sort: PropertySort = query.sort ?? 'relevance';
    const limit = Math.min(Math.max(query.limit ?? 20, 1), 50);

    let decoded: EncodedCursor | null = null;
    if (query.cursor) {
      try {
        decoded = decodeCursor(query.cursor, sort);
      } catch (err) {
        return Promise.reject(toAppError(err));
      }
    }

    const origin =
      sort === 'distance'
        ? decoded?.lat !== undefined && decoded.lng !== undefined
          ? { lat: decoded.lat, lng: decoded.lng }
          : (query.origin ?? DEFAULT_BALEWADI_ORIGIN)
        : query.origin;

    const queryText = query.query?.trim().toLowerCase();
    const cityFilter = query.city?.trim().toLowerCase();
    const localityFilter = query.locality?.trim().toLowerCase();

    const filtered = this.properties
      .filter((property) => {
        if (property.status !== 'active') return false;

        if (queryText) {
          const tokens = queryText.split(/\s+/).filter(Boolean);
          const haystack =
            `${property.title} ${property.locality} ${property.city} ${property.description}`.toLowerCase();
          if (!tokens.every((token) => haystack.includes(token))) return false;
        }

        if (cityFilter && property.city.toLowerCase() !== cityFilter) return false;
        if (localityFilter && !property.locality.toLowerCase().includes(localityFilter)) {
          return false;
        }
        if (query.gender && property.genderPolicy !== query.gender) return false;
        if (query.minRent !== undefined && property.startingRent < query.minRent) return false;
        if (query.maxRent !== undefined && property.startingRent > query.maxRent) return false;

        if (query.roomTypes && query.roomTypes.length > 0) {
          const wanted = new Set(query.roomTypes);
          if (!property.rooms.some((room) => wanted.has(room.roomType))) return false;
        }

        if (query.amenities && query.amenities.length > 0) {
          const available = new Set(property.amenityCodes);
          if (!query.amenities.every((code) => available.has(code))) return false;
        }

        if (query.origin && origin) {
          const dist = haversineMeters(
            origin.lat,
            origin.lng,
            property.location.lat,
            property.location.lng,
          );
          if (dist > query.origin.radiusKm * 1000) return false;
        }

        return true;
      })
      .map((property) => {
        const distanceMeters = origin
          ? haversineMeters(origin.lat, origin.lng, property.location.lat, property.location.lng)
          : null;
        return {
          property,
          distanceMeters,
          relScore: relevanceScore(property, queryText),
        };
      });

    filtered.sort((a, b) => {
      switch (sort) {
        case 'rent_asc':
          return (
            a.property.startingRent - b.property.startingRent ||
            a.property.id.localeCompare(b.property.id)
          );
        case 'rent_desc':
          return (
            b.property.startingRent - a.property.startingRent ||
            b.property.id.localeCompare(a.property.id)
          );
        case 'rating_desc': {
          const rDiff = (b.property.averageRating ?? 0) - (a.property.averageRating ?? 0);
          if (rDiff !== 0) return rDiff;
          const cDiff = b.property.reviewCount - a.property.reviewCount;
          if (cDiff !== 0) return cDiff;
          return b.property.id.localeCompare(a.property.id);
        }
        case 'distance':
          return (
            (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0) ||
            a.property.id.localeCompare(b.property.id)
          );
        case 'relevance':
        default: {
          const sDiff = b.relScore - a.relScore;
          if (sDiff !== 0) return sDiff;
          const tDiff = b.property.createdAt.localeCompare(a.property.createdAt);
          if (tDiff !== 0) return tDiff;
          return b.property.id.localeCompare(a.property.id);
        }
      }
    });

    const afterCursor = decoded
      ? filtered.filter((entry) => {
          switch (sort) {
            case 'rent_asc':
              return (
                entry.property.startingRent > decoded.k ||
                (entry.property.startingRent === decoded.k &&
                  entry.property.id.localeCompare(decoded.id) > 0)
              );
            case 'rent_desc':
              return (
                entry.property.startingRent < decoded.k ||
                (entry.property.startingRent === decoded.k &&
                  entry.property.id.localeCompare(decoded.id) < 0)
              );
            case 'rating_desc': {
              const rating = entry.property.averageRating ?? 0;
              const cursorCount = decoded.c ?? 0;
              if (rating !== decoded.k) return rating < decoded.k;
              if (entry.property.reviewCount !== cursorCount) {
                return entry.property.reviewCount < cursorCount;
              }
              return entry.property.id.localeCompare(decoded.id) < 0;
            }
            case 'distance': {
              const dist = entry.distanceMeters ?? 0;
              return (
                dist > decoded.k ||
                (dist === decoded.k && entry.property.id.localeCompare(decoded.id) > 0)
              );
            }
            case 'relevance':
            default: {
              const cursorTs = decoded.ts ?? '';
              if (entry.relScore !== decoded.k) return entry.relScore < decoded.k;
              if (entry.property.createdAt !== cursorTs) {
                return entry.property.createdAt.localeCompare(cursorTs) < 0;
              }
              return entry.property.id.localeCompare(decoded.id) < 0;
            }
          }
        })
      : filtered;

    const hasMore = afterCursor.length > limit;
    const window = afterCursor.slice(0, limit);

    const last = window[window.length - 1];
    let nextCursor: string | null = null;
    if (hasMore && last) {
      switch (sort) {
        case 'rent_asc':
        case 'rent_desc':
          nextCursor = encodeCursor({ sort, k: last.property.startingRent, id: last.property.id });
          break;
        case 'rating_desc':
          nextCursor = encodeCursor({
            sort,
            k: last.property.averageRating ?? 0,
            c: last.property.reviewCount,
            id: last.property.id,
          });
          break;
        case 'distance':
          nextCursor = encodeCursor({
            sort,
            k: last.distanceMeters ?? 0,
            id: last.property.id,
            lat: origin?.lat ?? DEFAULT_BALEWADI_ORIGIN.lat,
            lng: origin?.lng ?? DEFAULT_BALEWADI_ORIGIN.lng,
          });
          break;
        case 'relevance':
        default:
          nextCursor = encodeCursor({
            sort,
            k: last.relScore,
            ts: last.property.createdAt,
            id: last.property.id,
          });
          break;
      }
    }

    const items: PropertySummary[] = window.map(({ property, distanceMeters }) =>
      toSummary(property, distanceMeters),
    );

    return Promise.resolve({ items, nextCursor, hasMore });
  }

  listBranches(signal?: AbortSignal): Promise<PropertySummary[]> {
    if (signal?.aborted) {
      return Promise.reject(new AppError(ErrorCode.TIMEOUT, { message: 'Request aborted' }));
    }
    return Promise.resolve(
      this.properties
        .filter((property) => property.status === 'active')
        .sort((a, b) => {
          if (a.isFlagship !== b.isFlagship) return a.isFlagship ? -1 : 1;
          return a.createdAt.localeCompare(b.createdAt);
        })
        .map((property) => toSummary(property, null)),
    );
  }

  getById(id: string, signal?: AbortSignal): Promise<Property> {
    if (signal?.aborted) {
      return Promise.reject(new AppError(ErrorCode.TIMEOUT, { message: 'Request aborted' }));
    }
    const found = this.properties.find(
      (property) => property.id === id && property.status === 'active',
    );
    return found ? Promise.resolve(found) : Promise.reject(AppError.notFound('Property', id));
  }

  getBySlug(slug: string, signal?: AbortSignal): Promise<Property> {
    if (signal?.aborted) {
      return Promise.reject(new AppError(ErrorCode.TIMEOUT, { message: 'Request aborted' }));
    }
    const found = this.properties.find(
      (property) => property.slug === slug && property.status === 'active',
    );
    return found ? Promise.resolve(found) : Promise.reject(AppError.notFound('Property', slug));
  }

  listAmenities(signal?: AbortSignal): Promise<Amenity[]> {
    if (signal?.aborted) {
      return Promise.reject(new AppError(ErrorCode.TIMEOUT, { message: 'Request aborted' }));
    }
    return Promise.resolve([...this.amenities].sort((a, b) => a.sortOrder - b.sortOrder));
  }

  listReviews(propertyId: string, signal?: AbortSignal): Promise<PropertyReview[]> {
    if (signal?.aborted) {
      return Promise.reject(new AppError(ErrorCode.TIMEOUT, { message: 'Request aborted' }));
    }
    const active = this.properties.some(
      (property) => property.id === propertyId && property.status === 'active',
    );
    if (!active) return Promise.resolve([]);

    return Promise.resolve(
      this.reviews
        .filter((review) => review.propertyId === propertyId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  }

  listByOwner(ownerId: string, signal?: AbortSignal): Promise<PropertySummary[]> {
    if (signal?.aborted) {
      return Promise.reject(new AppError(ErrorCode.TIMEOUT, { message: 'Request aborted' }));
    }
    return Promise.resolve(this.properties.filter((property) => property.ownerId === ownerId));
  }
}
