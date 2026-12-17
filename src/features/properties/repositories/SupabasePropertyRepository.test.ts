import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AppSupabaseClient } from '@/core/api/supabase/types';
import { AppError, ErrorCode } from '@/core/errors';
import { SupabasePropertyRepository } from './SupabasePropertyRepository';

vi.mock('@/core/api/supabase/env', () => ({
  publicEnv: {
    NEXT_PUBLIC_DATA_DRIVER: 'supabase',
    NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'test-anon-key',
  },
}));

describe('SupabasePropertyRepository', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('unwraps the search edge function envelope and maps DTOs to domain models', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          data: [
            {
              id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
              slug: 'shree-swami-samarth-krupa-boys-pg-balewadi',
              title: 'Shree Swami Samarth Krupa Boys PG',
              city: 'Pune',
              locality: 'Balewadi High Street',
              gender_policy: 'male',
              lat: 18.5754,
              lng: 73.7676,
              starting_rent: 8500,
              available_beds: 4,
              total_beds: 12,
              cover_image_path: '/images/pgs/balewadi-cover.svg',
              cover_image_url: '/images/pgs/balewadi-cover.svg',
              amenity_codes: ['wifi', 'food'],
              average_rating: 4.5,
              review_count: 2,
              distance_meters: null,
            },
          ],
          meta: { next_cursor: 'cursor-2', has_more: true },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    const supabaseStub = {
      auth: { getSession: vi.fn().mockResolvedValue({ data: { session: null } }) },
    } as unknown as AppSupabaseClient;

    const repo = new SupabasePropertyRepository(supabaseStub);
    const page = await repo.search({ city: 'Pune', amenities: ['wifi', 'food'] });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const firstArg = fetchMock.mock.calls[0]?.[0];
    const calledUrl =
      typeof firstArg === 'string' ? firstArg : firstArg instanceof URL ? firstArg.toString() : '';
    expect(calledUrl).toContain('/functions/v1/api/v1/properties/search');
    expect(calledUrl).toContain('city=Pune');
    expect(page.items[0]?.startingRent).toBe(8500);
    expect(page.nextCursor).toBe('cursor-2');
    expect(page.hasMore).toBe(true);
  });

  it('maps INVALID_CURSOR error envelope from search edge function', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          data: null,
          error: { code: 'INVALID_CURSOR', message: 'Stale cursor' },
        }),
        { status: 400, headers: { 'content-type': 'application/json' } },
      ),
    );

    const supabaseStub = {
      auth: { getSession: vi.fn().mockResolvedValue({ data: { session: null } }) },
    } as unknown as AppSupabaseClient;

    const repo = new SupabasePropertyRepository(supabaseStub);
    await expect(repo.search({ cursor: 'stale' })).rejects.toSatisfy(
      (err: unknown) => AppError.is(err) && err.code === ErrorCode.INVALID_CURSOR,
    );
  });

  it('fetches active property detail with rooms, owner card (without phone), and signed URLs', async () => {
    const maybeSingle = vi.fn().mockResolvedValue({
      data: {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
        owner_id: '11111111-1111-4111-8111-111111111101',
        slug: 'shree-swami-samarth-krupa-boys-pg-balewadi',
        title: 'Shree Swami Samarth Krupa Boys PG',
        description: 'Boys PG on Balewadi High Street',
        address_line: 'Plot 14, Balewadi High Street',
        city: 'Pune',
        locality: 'Balewadi High Street',
        pincode: '411045',
        gender_policy: 'male',
        lat: 18.5754,
        lng: 73.7676,
        status: 'active',
        gate_closing_time: '23:00',
        visitors_allowed: true,
        smoking_allowed: false,
        alcohol_allowed: false,
        non_veg_allowed: true,
        notice_period_days: 30,
        starting_rent: 8500,
        available_beds: 2,
        total_beds: 4,
        amenity_codes: ['wifi'],
        cover_image_path: 'pg-01/cover.webp',
        rating_avg: 4.5,
        rating_count: 2,
        created_at: '2026-11-28T10:00:00.000Z',
        updated_at: '2026-12-01T10:00:00.000Z',
        rooms: [
          {
            id: 'room-1',
            property_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
            room_type: 'triple',
            monthly_rent: 8500,
            security_deposit: 15000,
            total_beds: 4,
            available_beds: 2,
            has_ac: false,
            has_attached_bathroom: true,
            floor: 1,
          },
        ],
        property_images: [
          { id: 'img-1', storage_path: 'pg-01/cover.webp', sort_order: 0, is_cover: true },
        ],
      },
      error: null,
    });

    const queryChain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      abortSignal: vi.fn().mockReturnThis(),
      maybeSingle,
    };

    const createSignedUrls = vi.fn().mockResolvedValue({
      data: [{ path: 'pg-01/cover.webp', signedUrl: 'https://proj.supabase.co/signed/cover.webp' }],
    });

    const supabaseStub = {
      from: vi.fn().mockReturnValue(queryChain),
      rpc: vi.fn().mockResolvedValue({
        data: [
          {
            owner_id: '11111111-1111-4111-8111-111111111101',
            full_name: 'Rajesh Kulkarni',
            is_verified: true,
            avg_response_minutes: 25,
          },
        ],
        error: null,
      }),
      storage: { from: vi.fn().mockReturnValue({ createSignedUrls }) },
    } as unknown as AppSupabaseClient;

    const repo = new SupabasePropertyRepository(supabaseStub);
    const property = await repo.getBySlug('shree-swami-samarth-krupa-boys-pg-balewadi');

    expect(property.title).toBe('Shree Swami Samarth Krupa Boys PG');
    expect(property.coverImageUrl).toBe('https://proj.supabase.co/signed/cover.webp');
    expect(property.ownerCard.fullName).toBe('Rajesh Kulkarni');
    expect(property.ownerCard).not.toHaveProperty('phone');
  });

  it('throws NOT_FOUND when getBySlug finds no active property', async () => {
    const queryChain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    };

    const supabaseStub = {
      from: vi.fn().mockReturnValue(queryChain),
    } as unknown as AppSupabaseClient;

    const repo = new SupabasePropertyRepository(supabaseStub);
    await expect(repo.getBySlug('missing-slug')).rejects.toSatisfy(
      (err: unknown) => AppError.is(err) && err.code === ErrorCode.NOT_FOUND,
    );
  });

  it('lists amenities and reviews and maps Supabase errors to AppError', async () => {
    const amenitiesChain = {
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({
        data: [
          { code: 'wifi', label_key: 'amenities.wifi', category: 'essentials', sort_order: 1 },
        ],
        error: null,
      }),
    };

    const reviewsChain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({
        data: null,
        error: { code: '42501', message: 'permission denied' },
      }),
    };

    const supabaseStub = {
      from: vi.fn((table: string) => (table === 'amenities' ? amenitiesChain : reviewsChain)),
    } as unknown as AppSupabaseClient;

    const repo = new SupabasePropertyRepository(supabaseStub);
    const amenities = await repo.listAmenities();
    expect(amenities).toEqual([
      { code: 'wifi', labelKey: 'amenities.wifi', category: 'essentials', sortOrder: 1 },
    ]);

    await expect(repo.listReviews('prop-1')).rejects.toSatisfy(
      (err: unknown) => AppError.is(err) && err.code === ErrorCode.FORBIDDEN,
    );
  });

  it('fetches property by id, reviews list, and owner properties', async () => {
    const singleChain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({
        data: {
          id: 'prop-1',
          owner_id: 'owner-1',
          slug: 'test-pg',
          title: 'Test PG',
          description: 'Desc',
          address_line: 'Addr',
          city: 'Pune',
          locality: 'Balewadi',
          pincode: '411045',
          gender_policy: 'male',
          lat: 18.5,
          lng: 73.7,
          status: 'active',
          gate_closing_time: null,
          visitors_allowed: true,
          smoking_allowed: false,
          alcohol_allowed: false,
          non_veg_allowed: true,
          notice_period_days: 30,
          starting_rent: 8500,
          available_beds: 2,
          total_beds: 4,
          amenity_codes: [],
          cover_image_path: '/images/pgs/balewadi-cover.svg',
          rating_avg: null,
          rating_count: 0,
          created_at: '2026-12-01T00:00:00Z',
          updated_at: '2026-12-01T00:00:00Z',
          rooms: [],
          property_images: [],
        },
        error: null,
      }),
    };

    const reviewsChain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({
        data: [
          {
            id: 'rev-1',
            property_id: 'prop-1',
            author_display_name: 'Rohan S.',
            rating: 5,
            comment: 'Great stay',
            created_at: '2026-12-01T00:00:00Z',
          },
        ],
        error: null,
      }),
    };

    const ownerChain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({
        data: [
          {
            id: 'prop-1',
            slug: 'test-pg',
            title: 'Test PG',
            city: 'Pune',
            locality: 'Balewadi',
            gender_policy: 'male',
            lat: 18.5,
            lng: 73.7,
            starting_rent: 8500,
            available_beds: 2,
            total_beds: 4,
            cover_image_path: '/images/pgs/balewadi-cover.svg',
            amenity_codes: [],
            rating_avg: null,
            rating_count: 0,
          },
        ],
        error: null,
      }),
    };

    let propertiesCalls = 0;
    const supabaseStub = {
      from: vi.fn((table: string) => {
        if (table === 'reviews') return reviewsChain;
        propertiesCalls += 1;
        return propertiesCalls === 1 ? singleChain : ownerChain;
      }),
      rpc: vi.fn().mockResolvedValue({ data: [], error: null }),
    } as unknown as AppSupabaseClient;

    const repo = new SupabasePropertyRepository(supabaseStub);
    const detail = await repo.getById('prop-1');
    expect(detail.slug).toBe('test-pg');
    expect(detail.ownerCard.fullName).toBe('Property Host');

    const reviews = await repo.listReviews('prop-1');
    expect(reviews).toHaveLength(1);

    const owned = await repo.listByOwner('owner-1');
    expect(owned).toHaveLength(1);
    expect(owned[0]?.coverImageUrl).toBe('/images/pgs/balewadi-cover.svg');
  });
});
