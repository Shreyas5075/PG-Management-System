import { invokeEdgeFunction } from '@/core/api';
import { publicEnv } from '@/core/api/supabase/env';
import { mapSupabaseError } from '@/core/api/supabase/mapSupabaseError';
import type { AppSupabaseClient } from '@/core/api/supabase/types';
import type { Page } from '@/core/api/envelope';
import { AppError } from '@/core/errors';
import type {
  Amenity,
  BedSlot,
  NearbyLandmark,
  OwnerPublicCard,
  PgServiceItem,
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

interface BedRow {
  id: string;
  room_id: string;
  bed_label: string;
  is_occupied: boolean;
}

interface RoomRow {
  id: string;
  property_id: string;
  room_number?: string;
  room_type: Room['roomType'];
  monthly_rent: number;
  security_deposit: number;
  total_beds: number;
  available_beds: number;
  has_ac: boolean;
  has_attached_bathroom: boolean;
  floor: number | null;
  beds?: BedRow[];
}

interface ServiceRow {
  id: string;
  code: string;
  category: PgServiceItem['category'];
  title: string;
  description: string;
  timing: string | null;
  included_in_rent: boolean;
  sort_order: number;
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
  branch_label?: string;
  is_flagship?: boolean;
  nearby_landmarks?: unknown;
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
  property_services?: ServiceRow[];
}

function mapSummaryDto(dto: PropertySummaryDto): PropertySummary {
  return {
    id: dto.id,
    slug: dto.slug,
    branchLabel: dto.branch_label ?? dto.locality,
    isFlagship: dto.is_flagship ?? false,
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

function mapBedsForRoom(row: RoomRow, roomNumber: string): BedSlot[] {
  if (Array.isArray(row.beds) && row.beds.length > 0) {
    return [...row.beds]
      .sort((a, b) => a.bed_label.localeCompare(b.bed_label))
      .map((bed) => ({
        id: bed.id,
        roomId: bed.room_id,
        bedLabel: bed.bed_label,
        isOccupied: bed.is_occupied,
      }));
  }

  return Array.from({ length: row.total_beds }, (_, index) => {
    const suffix = String.fromCharCode(65 + index);
    return {
      id: `${row.id}-bed-${index + 1}`,
      roomId: row.id,
      bedLabel: `${roomNumber || 'Bed'}-${suffix}`,
      isOccupied: index >= row.available_beds,
    };
  });
}

function mapRoomRow(row: RoomRow, index: number): Room {
  const roomNumber =
    row.room_number && row.room_number.trim().length > 0
      ? row.room_number.trim()
      : String((row.floor ?? 1) * 100 + index + 1);
  return {
    id: row.id,
    propertyId: row.property_id,
    roomNumber,
    roomType: row.room_type,
    monthlyRent: row.monthly_rent,
    securityDeposit: row.security_deposit,
    totalBeds: row.total_beds,
    availableBeds: row.available_beds,
    hasAc: row.has_ac,
    hasAttachedBathroom: row.has_attached_bathroom,
    floor: row.floor,
    beds: mapBedsForRoom(row, roomNumber),
  };
}

function parseNearbyLandmarks(raw: unknown): NearbyLandmark[] {
  if (!Array.isArray(raw)) return [];
  const items: NearbyLandmark[] = [];
  for (const entry of raw) {
    if (
      typeof entry === 'object' &&
      entry !== null &&
      typeof (entry as Record<string, unknown>).name === 'string' &&
      typeof (entry as Record<string, unknown>).distanceText === 'string'
    ) {
      const rec = entry as Record<string, unknown>;
      items.push({
        name: rec.name as string,
        distanceText: rec.distanceText as string,
        category: typeof rec.category === 'string' ? rec.category : 'landmark',
      });
    }
  }
  return items;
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

  async listBranches(signal?: AbortSignal): Promise<PropertySummary[]> {
    let builder = this.supabase
      .from('properties')
      .select(
        'id, slug, branch_label, is_flagship, title, city, locality, gender_policy, lat, lng, starting_rent, available_beds, total_beds, cover_image_path, amenity_codes, rating_avg, rating_count',
      )
      .eq('status', 'active')
      .order('is_flagship', { ascending: false })
      .order('created_at', { ascending: true });

    if (signal) {
      builder = builder.abortSignal(signal);
    }

    const { data, error } = await builder;
    if (error) throw mapSupabaseError(error);

    return data.map((row) => ({
      id: row.id,
      slug: row.slug,
      branchLabel: row.branch_label,
      isFlagship: row.is_flagship,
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
        'id, slug, branch_label, is_flagship, title, city, locality, gender_policy, lat, lng, starting_rent, available_beds, total_beds, cover_image_path, amenity_codes, rating_avg, rating_count',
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
      branchLabel: row.branch_label,
      isFlagship: row.is_flagship,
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
        'id, owner_id, slug, branch_label, is_flagship, nearby_landmarks, title, description, address_line, city, locality, pincode, gender_policy, lat, lng, status, gate_closing_time, visitors_allowed, smoking_allowed, alcohol_allowed, non_veg_allowed, notice_period_days, starting_rent, available_beds, total_beds, amenity_codes, cover_image_path, rating_avg, rating_count, created_at, updated_at, rooms(*, beds(*)), property_images(*), property_services(*)',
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

    const rooms = [...row.rooms]
      .sort((a, b) => a.monthly_rent - b.monthly_rent)
      .map((room, index) => mapRoomRow(room, index));

    const services: PgServiceItem[] = [...(row.property_services ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((svc) => ({
        code: svc.code,
        category: svc.category,
        title: svc.title,
        description: svc.description,
        timing: svc.timing,
        includedInRent: svc.included_in_rent,
      }));

    return {
      id: row.id,
      slug: row.slug,
      branchLabel: row.branch_label ?? row.locality,
      isFlagship: row.is_flagship ?? false,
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
      services,
      nearbyLandmarks: parseNearbyLandmarks(row.nearby_landmarks),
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
