import { createClient } from '@supabase/supabase-js';
import {
  parseSearchParamsToFilters,
  propertySearchQuerySchema,
} from '../../../src/features/properties/schemas/propertySearchSchema.ts';

interface SearchRpcRow {
  id: string;
  slug: string;
  title: string;
  city: string;
  locality: string;
  gender_policy: 'male' | 'female' | 'coed';
  lat: number;
  lng: number;
  starting_rent: number;
  available_beds: number;
  total_beds: number;
  cover_image_path: string | null;
  amenity_codes: string[];
  average_rating: number | null;
  review_count: number;
  distance_meters: number | null;
  cursor_token: string;
}

const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, OPTIONS',
  'access-control-allow-headers': 'authorization, apikey, content-type, idempotency-key',
};

function jsonResponse(
  status: number,
  body: unknown,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

async function computeEtag(payload: string): Promise<string> {
  const bytes = new TextEncoder().encode(payload);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `"${hex.slice(0, 24)}"`;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  const url = new URL(req.url);
  if (req.method !== 'GET' || !url.pathname.endsWith('/v1/properties/search')) {
    return jsonResponse(404, {
      data: null,
      error: { code: 'NOT_FOUND', message: 'Endpoint not found' },
    });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (!supabaseUrl || !supabaseAnonKey) {
    return jsonResponse(500, {
      data: null,
      error: { code: 'UNKNOWN', message: 'Supabase edge environment missing' },
    });
  }

  const { filters, droppedInvalid } = parseSearchParamsToFilters(url.searchParams);
  const cursorRaw = url.searchParams.get('cursor');
  const limitRaw = url.searchParams.get('limit') ?? '20';

  const parsedQuery = propertySearchQuerySchema.safeParse({
    ...filters,
    cursor: cursorRaw,
    limit: limitRaw,
  });

  if (!parsedQuery.success) {
    return jsonResponse(422, {
      data: null,
      error: {
        code: 'VALIDATION_FAILED',
        message: 'Invalid search query parameters',
      },
    });
  }

  const q = parsedQuery.data;
  const limit = q.limit ?? 20;

  const authHeader = req.headers.get('authorization');
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: authHeader ? { headers: { Authorization: authHeader } } : undefined,
    auth: { persistSession: false },
  });

  const { data, error } = await supabase.rpc('search_properties', {
    p_query: q.query ?? null,
    p_city: q.city ?? null,
    p_locality: q.locality ?? null,
    p_min_rent: q.minRent ?? null,
    p_max_rent: q.maxRent ?? null,
    p_gender: q.gender ?? null,
    p_room_types: q.roomTypes ?? null,
    p_amenities: q.amenities ?? null,
    p_lat: q.origin?.lat ?? null,
    p_lng: q.origin?.lng ?? null,
    p_radius_km: q.origin?.radiusKm ?? null,
    p_sort: q.sort ?? 'relevance',
    p_cursor: q.cursor ?? null,
    p_limit: limit,
  });

  if (error) {
    if (error.code === 'P0104') {
      return jsonResponse(400, {
        data: null,
        error: { code: 'INVALID_CURSOR', message: 'Stale or invalid search cursor' },
      });
    }
    return jsonResponse(500, {
      data: null,
      error: { code: 'UNKNOWN', message: error.message },
    });
  }

  const rows = (data ?? []) as SearchRpcRow[];
  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  const nextCursor = hasMore ? (pageRows[pageRows.length - 1]?.cursor_token ?? null) : null;

  const storagePaths = Array.from(
    new Set(
      pageRows
        .map((row) => row.cover_image_path)
        .filter((path): path is string => Boolean(path) && !path!.startsWith('/')),
    ),
  );

  const signedUrlMap = new Map<string, string>();
  if (storagePaths.length > 0) {
    const signed = await supabase.storage.from('property-images').createSignedUrls(storagePaths, 900);
    if (signed.data) {
      for (const item of signed.data) {
        if (item.path && item.signedUrl) {
          signedUrlMap.set(item.path, item.signedUrl);
        }
      }
    }
  }

  const items = pageRows.map(({ cursor_token: _cursor, ...rest }) => ({
    ...rest,
    average_rating: rest.average_rating === null ? null : Number(rest.average_rating),
    cover_image_url: rest.cover_image_path
      ? rest.cover_image_path.startsWith('/')
        ? rest.cover_image_path
        : (signedUrlMap.get(rest.cover_image_path) ?? null)
      : null,
  }));

  const payload = JSON.stringify({
    data: items,
    meta: {
      next_cursor: nextCursor,
      has_more: hasMore,
      dropped_invalid: droppedInvalid,
    },
  });

  const etag = await computeEtag(payload);
  const cacheHeaders = {
    'cache-control': 'public, max-age=30, stale-while-revalidate=60',
    etag,
  };

  if (req.headers.get('if-none-match') === etag) {
    return new Response(null, { status: 304, headers: { ...CORS_HEADERS, ...cacheHeaders } });
  }

  return new Response(payload, {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
      ...cacheHeaders,
    },
  });
});
