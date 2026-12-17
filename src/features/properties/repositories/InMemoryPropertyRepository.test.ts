import { describe, expect, it } from 'vitest';
import { AppError, ErrorCode } from '@/core/errors';
import { InMemoryPropertyRepository } from './InMemoryPropertyRepository';
import { SEED_AMENITIES, SEED_PROPERTIES, SEED_REVIEWS } from './seedProperties';

function createSeededRepo(): InMemoryPropertyRepository {
  return new InMemoryPropertyRepository(SEED_PROPERTIES, SEED_AMENITIES, SEED_REVIEWS);
}

describe('InMemoryPropertyRepository', () => {
  it('excludes draft wings from public listBranches, search, and detail lookups', async () => {
    const repo = createSeededRepo();

    const branches = await repo.listBranches();
    expect(branches).toHaveLength(3);
    expect(branches[0]?.slug).toBe('shree-swami-samarth-krupa-boys-pg-balewadi');
    expect(branches[0]?.isFlagship).toBe(true);

    const page = await repo.search({ limit: 50 });
    expect(page.items).toHaveLength(3);
    expect(page.items.some((item) => item.slug === 'baner-link-road-new-boys-pg-draft')).toBe(
      false,
    );

    await expect(repo.getBySlug('baner-link-road-new-boys-pg-draft')).rejects.toSatisfy(
      (err: unknown) => AppError.is(err) && err.code === ErrorCode.NOT_FOUND,
    );
  });

  it('exposes individual beds, room numbers, and included PG services on detail lookups', async () => {
    const repo = createSeededRepo();
    const balewadi = await repo.getBySlug('shree-swami-samarth-krupa-boys-pg-balewadi');

    expect(balewadi.rooms).toHaveLength(4);
    expect(balewadi.availableBeds).toBe(5);
    expect(balewadi.totalBeds).toBe(8);
    expect(balewadi.rooms[0]?.roomNumber).toBe('101');
    expect(balewadi.rooms[1]?.beds).toHaveLength(2);
    expect(balewadi.services.length).toBeGreaterThanOrEqual(5);
    expect(balewadi.nearbyLandmarks.length).toBeGreaterThanOrEqual(3);
  });

  it('filters by city, gender, rent bounds, roomTypes, and ANDed amenities', async () => {
    const repo = createSeededRepo();

    const result = await repo.search({
      city: 'Pune',
      gender: 'male',
      minRent: 8000,
      maxRent: 9000,
      roomTypes: ['triple'],
      amenities: ['wifi', 'food', 'ac'],
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.slug).toBe('shree-swami-samarth-krupa-boys-pg-balewadi');
  });

  it('paginates with keyset cursors without duplicates or skips', async () => {
    const repo = createSeededRepo();

    const page1 = await repo.search({ sort: 'rent_asc', limit: 2 });
    expect(page1.items).toHaveLength(2);
    expect(page1.hasMore).toBe(true);
    expect(page1.nextCursor).toBeTruthy();

    const page2 = await repo.search({ sort: 'rent_asc', limit: 2, cursor: page1.nextCursor });
    expect(page2.items).toHaveLength(1);
    expect(page2.hasMore).toBe(false);
    expect(page2.nextCursor).toBeNull();

    const allSlugs = [...page1.items, ...page2.items].map((item) => item.slug);
    expect(new Set(allSlugs).size).toBe(3);
  });

  it('sorts by distance and anchors origin in the cursor', async () => {
    const repo = createSeededRepo();
    const page1 = await repo.search({
      sort: 'distance',
      origin: { lat: 18.5754, lng: 73.7676, radiusKm: 25 },
      limit: 2,
    });

    expect(page1.items[0]?.slug).toBe('shree-swami-samarth-krupa-boys-pg-balewadi');
    expect(page1.items[0]?.distanceMeters).toBe(0);
    expect(page1.nextCursor).toBeTruthy();

    // Passing a moved origin on page 2 still preserves the cursor's anchored origin.
    const page2 = await repo.search({
      sort: 'distance',
      origin: { lat: 19.0607, lng: 72.8295, radiusKm: 200 },
      cursor: page1.nextCursor,
      limit: 2,
    });
    expect(page2.items).toHaveLength(1);
  });

  it('rejects malformed or sort-mismatched cursors with INVALID_CURSOR', async () => {
    const repo = createSeededRepo();
    const page1 = await repo.search({ sort: 'rent_asc', limit: 2 });

    await expect(repo.search({ sort: 'rent_asc', cursor: 'bad-token' })).rejects.toSatisfy(
      (err: unknown) => AppError.is(err) && err.code === ErrorCode.INVALID_CURSOR,
    );

    await expect(repo.search({ sort: 'rent_desc', cursor: page1.nextCursor })).rejects.toSatisfy(
      (err: unknown) => AppError.is(err) && err.code === ErrorCode.INVALID_CURSOR,
    );
  });

  it('returns unrated studio wing with null rating and empty reviews list', async () => {
    const repo = createSeededRepo();
    const studioWing = await repo.getBySlug('shree-swami-samarth-krupa-studio-baner');
    expect(studioWing.averageRating).toBeNull();
    expect(studioWing.reviewCount).toBe(0);

    const reviews = await repo.listReviews(studioWing.id);
    expect(reviews).toEqual([]);
  });

  it('rejects aborted requests with TIMEOUT', async () => {
    const repo = createSeededRepo();
    const controller = new AbortController();
    controller.abort();

    await expect(repo.search({}, controller.signal)).rejects.toSatisfy(
      (err: unknown) => AppError.is(err) && err.code === ErrorCode.TIMEOUT,
    );
  });
});
