import { invokeEdgeFunction } from '@/core/api';
import { publicEnv } from '@/core/api/supabase/env';
import { mapSupabaseError } from '@/core/api/supabase/mapSupabaseError';
import type { AppSupabaseClient } from '@/core/api/supabase/types';
import type { Page } from '@/core/api/envelope';
import { AppError } from '@/core/errors';
import type {
  Amenity,
  OwnerPublicCard,
  Property,
  PropertyImage,
  PropertyReview,
  PropertySummary,
  Room,
} from '../models/Property';
import type { PropertySearchQuery } from '../models/PropertySearch';
import {
  propertySearchResponseSchema,
  type PropertySummaryDto,
} from '../schemas/propertySearchSchema';
import type { PropertyRepository } from './PropertyRepository';

interface RoomRow {
  id: string;
  property_id: string;
  room_type: Room['roomType'];
  monthly_rent: number;
  security_deposit: number;
  total_beds: number;
  available_beds: number;
  has_ac: boolean;
  has_attached_bathroom: boolean;
  floor: number | null;
}

interface ImageRow {
  id: string;
  storage_path: string;
  sort_order: number;
  is_cover: boolean;
}

interface PropertyDetailRow {
  id: string;
  owner_id: string;
  slug: string;
  title: string;
  description: string;
  address_line: string;
  city: string;
  locality: string;
  pincode: string;
  gender_policy: Property['genderPolicy'];
  lat: number;
  lng: number;
  status: Property['status'];
  gate_closing_time: string | null;
  visitors_allowed: boolean;
  smoking_allowed: boolean;
  alcohol_allowed: boolean;
  non_veg_allowed: boolean;
  notice_period_days: number | null;
  starting_rent: number;
  available_beds: number;
  total_beds: number;
  amenity_codes: string[];
  cover_image_path: string | null;
  rating_avg: number | null;
  rating_count: number;
  created_at: string;
  updated_at: string;
  rooms: RoomRow[];
  property_images: ImageRow[];
}

function mapSummaryDto(dto: PropertySummaryDto): PropertySummary {
  return {
    id: dto.id,
    slug: dto.slug,
    title: dto.title,
    city: dto.city,
    locality: dto.locality,
    genderPolicy: dto.gender_policy,
    location: { lat: dto.lat, lng: dto.lng },
    startingRent: dto.starting_rent,
    availableBeds: dto.available_beds,
    totalBeds: dto.total_beds,
    coverImagePath: dto.cover_image_path,
    coverImageUrl:
      dto.cover_image_url ?? (dto.cover_image_path?.startsWith('/') ? dto.cover_image_path : null),
    amenityCodes: dto.amenity_codes,
    averageRating: dto.average_rating,
    reviewCount: dto.review_count,
    distanceMeters: dto.distance_meters,
  };
}

function mapRoomRow(row: RoomRow): Room {
  return {
    id: row.id,
    propertyId: row.property_id,
    roomType: row.room_type,
    monthlyRent: row.monthly_rent,
    securityDeposit: row.security_deposit,
    totalBeds: row.total_beds,
    availableBeds: row.available_beds,
    hasAc: row.has_ac,
    hasAttachedBathroom: row.has_attached_bathroom,
    floor: row.floor,
  };
}

/**
 * Production PropertyRepository backed by the Supabase Search Edge Function
 * (keyset search + ETag) and PostgREST embedded select (detail + RLS).
 */
export class SupabasePropertyRepository implements PropertyRepository {
  constructor(protected readonly supabase: AppSupabaseClient) {}

  async search(query: PropertySearchQuery, signal?: AbortSignal): Promise<Page<PropertySummary>> {
    const baseUrl = publicEnv.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!baseUrl || !anonKey) {
      throw AppError.notImplemented('SupabasePropertyRepository.search');
    }

    const { data: sessionData } = await this.supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token ?? null;

    const result = await invokeEdgeFunction(baseUrl, accessToken, {
      path: 'properties/search',
      method: 'GET',
      headers: { apikey: anonKey },
      query: {
        query: query.query,
        city: query.city,
        locality: query.locality,
        min_rent: query.minRent,
        max_rent: query.maxRent,
        gender: query.gender,
        room_type: query.roomTypes,
        amenities: query.amenities,
        lat: query.origin?.lat,
        lng: query.origin?.lng,
        radius_km: query.origin?.radiusKm,
        sort: query.sort,
        cursor: query.cursor ?? undefined,
        limit: query.limit,
      },
      schema: propertySearchResponseSchema,
      signal,
    });

    return {
      items: result.data.map(mapSummaryDto),
      nextCursor: result.meta?.next_cursor ?? null,
      hasMore: Boolean(result.meta?.has_more),
    };
  }

  getById(id: string, signal?: AbortSignal): Promise<Property> {
    return this.fetchPropertyDetail('id', id, signal);
  }

  getBySlug(slug: string, signal?: AbortSignal): Promise<Property> {
    return this.fetchPropertyDetail('slug', slug, signal);
  }

  async listAmenities(signal?: AbortSignal): Promise<Amenity[]> {
    let builder = this.supabase
      .from('amenities')
      .select('code, label_key, category, sort_order')
      .order('sort_order', { ascending: true });

    if (signal) {
      builder = builder.abortSignal(signal);
    }

    const { data, error } = await builder;
    if (error) throw mapSupabaseError(error);

    return data.map((row) => ({
      code: row.code,
      labelKey: row.label_key,
      category: row.category,
      sortOrder: row.sort_order,
    }));
  }

  async listReviews(propertyId: string, signal?: AbortSignal): Promise<PropertyReview[]> {
    let builder = this.supabase
      .from('reviews')
      .select('id, property_id, author_display_name, rating, comment, created_at')
      .eq('property_id', propertyId)
      .eq('is_hidden', false)
      .order('created_at', { ascending: false });

    if (signal) {
      builder = builder.abortSignal(signal);
    }

    const { data, error } = await builder;
    if (error) throw mapSupabaseError(error);

    return data.map((row) => ({
      id: row.id,
      propertyId: row.property_id,
      authorDisplayName: row.author_display_name,
      rating: row.rating,
      comment: row.comment,
      createdAt: row.created_at,
    }));
  }

  async listByOwner(ownerId: string, signal?: AbortSignal): Promise<PropertySummary[]> {
    let builder = this.supabase
      .from('properties')
      .select(
        'id, slug, title, city, locality, gender_policy, lat, lng, starting_rent, available_beds, total_beds, cover_image_path, amenity_codes, rating_avg, rating_count',
      )
      .eq('owner_id', ownerId)
      .order('updated_at', { ascending: false });

    if (signal) {
      builder = builder.abortSignal(signal);
    }

    const { data, error } = await builder;
    if (error) throw mapSupabaseError(error);

    return data.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      city: row.city,
      locality: row.locality,
      genderPolicy: row.gender_policy,
      location: { lat: row.lat, lng: row.lng },
      startingRent: row.starting_rent,
      availableBeds: row.available_beds,
      totalBeds: row.total_beds,
      coverImagePath: row.cover_image_path,
      coverImageUrl: row.cover_image_path?.startsWith('/') ? row.cover_image_path : null,
      amenityCodes: row.amenity_codes,
      averageRating: row.rating_avg,
      reviewCount: row.rating_count,
      distanceMeters: null,
    }));
  }

  private async fetchPropertyDetail(
    column: 'id' | 'slug',
    value: string,
    signal?: AbortSignal,
  ): Promise<Property> {
    let builder = this.supabase
      .from('properties')
      .select(
        'id, owner_id, slug, title, description, address_line, city, locality, pincode, gender_policy, lat, lng, status, gate_closing_time, visitors_allowed, smoking_allowed, alcohol_allowed, non_veg_allowed, notice_period_days, starting_rent, available_beds, total_beds, amenity_codes, cover_image_path, rating_avg, rating_count, created_at, updated_at, rooms(*), property_images(*)',
      )
      .eq(column, value)
      .eq('status', 'active');

    if (signal) {
      builder = builder.abortSignal(signal);
    }

    const { data, error } = await builder.maybeSingle();
    if (error) throw mapSupabaseError(error);
    if (!data) throw AppError.notFound('Property', value);

    const row = data as unknown as PropertyDetailRow;

    const ownerCard = await this.fetchOwnerCard(row.id, row.owner_id);
    const images = await this.resolveImages(row.property_images);
    const coverImage = images.find((img) => img.isCover) ?? images[0];

    const rooms = [...row.rooms].sort((a, b) => a.monthly_rent - b.monthly_rent).map(mapRoomRow);

    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      description: row.description,
      addressLine: row.address_line,
      city: row.city,
      locality: row.locality,
      pincode: row.pincode,
      genderPolicy: row.gender_policy,
      location: { lat: row.lat, lng: row.lng },
      status: row.status,
      ownerId: row.owner_id,
      ownerCard,
      startingRent: row.starting_rent,
      availableBeds: row.available_beds,
      totalBeds: row.total_beds,
      coverImagePath: row.cover_image_path,
      coverImageUrl:
        coverImage?.signedUrl ??
        (row.cover_image_path?.startsWith('/') ? row.cover_image_path : null),
      amenityCodes: row.amenity_codes,
      averageRating: row.rating_avg,
      reviewCount: row.rating_count,
      distanceMeters: null,
      rules: {
        gateClosingTime: row.gate_closing_time,
        visitorsAllowed: row.visitors_allowed,
        smokingAllowed: row.smoking_allowed,
        alcoholAllowed: row.alcohol_allowed,
        nonVegAllowed: row.non_veg_allowed,
        noticePeriodDays: row.notice_period_days,
      },
      rooms,
      images,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private async fetchOwnerCard(propertyId: string, ownerId: string): Promise<OwnerPublicCard> {
    const { data, error } = await this.supabase.rpc('get_property_owner_card', {
      p_property_id: propertyId,
    });
    if (error) throw mapSupabaseError(error);

    const card = Array.isArray(data) ? data[0] : undefined;
    if (!card) {
      return {
        ownerId,
        fullName: 'Property Host',
        isVerified: false,
        avgResponseMinutes: null,
      };
    }

    return {
      ownerId: card.owner_id,
      fullName: card.full_name,
      isVerified: card.is_verified,
      avgResponseMinutes: card.avg_response_minutes,
    };
  }

  private async resolveImages(rows: ImageRow[]): Promise<PropertyImage[]> {
    const sorted = [...rows].sort((a, b) => {
      if (a.is_cover !== b.is_cover) return a.is_cover ? -1 : 1;
      return a.sort_order - b.sort_order;
    });

    const storagePaths = Array.from(
      new Set(
        sorted
          .map((img) => img.storage_path)
          .filter((path) => path.length > 0 && !path.startsWith('/')),
      ),
    );

    const signedUrlMap = new Map<string, string>();
    if (storagePaths.length > 0) {
      const { data } = await this.supabase.storage
        .from('property-images')
        .createSignedUrls(storagePaths, 900);
      if (data) {
        for (const item of data) {
          if (item.path && item.signedUrl) {
            signedUrlMap.set(item.path, item.signedUrl);
          }
        }
      }
    }

    return sorted.map((row) => ({
      id: row.id,
      storagePath: row.storage_path,
      signedUrl: row.storage_path.startsWith('/')
        ? row.storage_path
        : (signedUrlMap.get(row.storage_path) ?? null),
      sortOrder: row.sort_order,
      isCover: row.is_cover,
    }));
  }
}
