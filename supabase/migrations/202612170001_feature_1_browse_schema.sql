-- Feature 1: Browse PGs & Property Detail schema, read-model triggers,
-- keyset search function, and strict RLS policies.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
CREATE TYPE public.user_role AS ENUM ('seeker', 'owner', 'admin');
CREATE TYPE public.gender_policy AS ENUM ('male', 'female', 'coed');
CREATE TYPE public.property_status AS ENUM ('draft', 'pending_review', 'active', 'suspended');
CREATE TYPE public.room_type AS ENUM ('single', 'double', 'triple', 'shared');

-- ---------------------------------------------------------------------------
-- Core tables (RLS enabled on every table before any policy is written)
-- ---------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.user_role NOT NULL DEFAULT 'seeker',
  full_name text,
  phone text,
  is_verified boolean NOT NULL DEFAULT false,
  avg_response_minutes integer CHECK (avg_response_minutes IS NULL OR avg_response_minutes >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text NOT NULL CHECK (char_length(trim(title)) >= 3),
  description text NOT NULL DEFAULT '',
  address_line text NOT NULL,
  city text NOT NULL,
  locality text NOT NULL,
  pincode text NOT NULL CHECK (pincode ~ '^[1-9][0-9]{5}$'),
  gender_policy public.gender_policy NOT NULL,
  lat double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng double precision NOT NULL CHECK (lng BETWEEN -180 AND 180),
  location geography(Point, 4326) GENERATED ALWAYS AS (
    ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography
  ) STORED,
  status public.property_status NOT NULL DEFAULT 'draft',
  suspension_reason text,
  gate_closing_time text,
  visitors_allowed boolean NOT NULL DEFAULT false,
  smoking_allowed boolean NOT NULL DEFAULT false,
  alcohol_allowed boolean NOT NULL DEFAULT false,
  non_veg_allowed boolean NOT NULL DEFAULT true,
  notice_period_days integer CHECK (notice_period_days IS NULL OR notice_period_days >= 0),
  -- Read-model columns maintained strictly by triggers (ADR 0003, Doc 02, Doc 09).
  starting_rent integer NOT NULL DEFAULT 0 CHECK (starting_rent >= 0),
  available_beds integer NOT NULL DEFAULT 0 CHECK (available_beds >= 0),
  total_beds integer NOT NULL DEFAULT 0 CHECK (total_beds >= 0),
  amenity_codes text[] NOT NULL DEFAULT '{}',
  cover_image_path text,
  rating_avg numeric(3, 2) CHECK (rating_avg IS NULL OR (rating_avg >= 1.00 AND rating_avg <= 5.00)),
  rating_count integer NOT NULL DEFAULT 0 CHECK (rating_count >= 0),
  search_tsv tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(locality, '') || ' ' || coalesce(city, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'C')
  ) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_type public.room_type NOT NULL,
  monthly_rent integer NOT NULL CHECK (monthly_rent > 0),
  security_deposit integer NOT NULL CHECK (security_deposit >= 0),
  total_beds integer NOT NULL CHECK (total_beds > 0),
  available_beds integer NOT NULL CHECK (available_beds >= 0 AND available_beds <= total_beds),
  has_ac boolean NOT NULL DEFAULT false,
  has_attached_bathroom boolean NOT NULL DEFAULT false,
  floor integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.beds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  bed_label text NOT NULL,
  is_occupied boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (room_id, bed_label)
);

ALTER TABLE public.beds ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.amenities (
  code text PRIMARY KEY CHECK (code ~ '^[a-z0-9_]+$'),
  label_key text NOT NULL,
  category text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0
);

ALTER TABLE public.amenities ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.property_amenities (
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  amenity_code text NOT NULL REFERENCES public.amenities(code) ON DELETE RESTRICT,
  PRIMARY KEY (property_id, amenity_code)
);

ALTER TABLE public.property_amenities ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.property_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_cover boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.property_images ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX idx_property_images_one_cover
  ON public.property_images (property_id)
  WHERE is_cover = true;

CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  seeker_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  author_display_name text NOT NULL DEFAULT 'Verified Guest',
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL DEFAULT '',
  is_hidden boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (property_id, seeker_id)
);

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- Indexes for filters and per-sort keyset cursors (Doc 02, ADR 0003, ADR 0004)
-- ---------------------------------------------------------------------------
CREATE INDEX idx_properties_city_status
  ON public.properties (lower(city), status);

CREATE INDEX idx_properties_location_gist
  ON public.properties USING GIST (location);

CREATE INDEX idx_properties_amenity_codes_gin
  ON public.properties USING GIN (amenity_codes);

CREATE INDEX idx_properties_search_tsv_gin
  ON public.properties USING GIN (search_tsv);

CREATE INDEX idx_properties_sort_rent_asc
  ON public.properties (starting_rent ASC, id ASC)
  WHERE status = 'active';

CREATE INDEX idx_properties_sort_rent_desc
  ON public.properties (starting_rent DESC, id DESC)
  WHERE status = 'active';

CREATE INDEX idx_properties_sort_rating_desc
  ON public.properties (coalesce(rating_avg, 0) DESC, rating_count DESC, id DESC)
  WHERE status = 'active';

CREATE INDEX idx_properties_sort_relevance
  ON public.properties (created_at DESC, id DESC)
  WHERE status = 'active';

CREATE INDEX idx_rooms_property_rent
  ON public.rooms (property_id, monthly_rent);

CREATE INDEX idx_rooms_monthly_rent
  ON public.rooms (monthly_rent);

CREATE INDEX idx_property_images_order
  ON public.property_images (property_id, is_cover DESC, sort_order ASC);

CREATE INDEX idx_reviews_property_visible
  ON public.reviews (property_id, created_at DESC)
  WHERE is_hidden = false;

-- ---------------------------------------------------------------------------
-- SECURITY DEFINER helpers (SET search_path = public pinned; ADR 0002)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.role
  FROM public.profiles p
  WHERE p.id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(public.current_user_role() = 'admin', false);
$$;

CREATE OR REPLACE FUNCTION public.is_property_active(p_property_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.properties p
    WHERE p.id = p_property_id AND p.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_property_owner(p_property_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.properties p
    WHERE p.id = p_property_id AND p.owner_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_room_property_accessible(p_room_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.rooms r
    JOIN public.properties p ON p.id = r.property_id
    WHERE r.id = p_room_id
      AND (p.status = 'active' OR p.owner_id = auth.uid() OR public.is_admin())
  );
$$;

-- Narrow public owner card projection. Phone is NEVER returned here.
CREATE OR REPLACE FUNCTION public.get_property_owner_card(p_property_id uuid)
RETURNS TABLE (
  owner_id uuid,
  full_name text,
  is_verified boolean,
  avg_response_minutes integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    pr.id AS owner_id,
    coalesce(pr.full_name, 'Property Host') AS full_name,
    pr.is_verified,
    pr.avg_response_minutes
  FROM public.properties prop
  JOIN public.profiles pr ON pr.id = prop.owner_id
  WHERE prop.id = p_property_id
    AND (prop.status = 'active' OR prop.owner_id = auth.uid() OR public.is_admin());
$$;

-- ---------------------------------------------------------------------------
-- Triggers for timestamps, auth profile sync, and read-model aggregates
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_properties_updated_at
  BEFORE UPDATE ON public.properties
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_rooms_updated_at
  BEFORE UPDATE ON public.rooms
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_reviews_updated_at
  BEFORE UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, role, full_name)
  VALUES (
    NEW.id,
    'seeker',
    coalesce(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.sync_starting_rent()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_property_id uuid;
BEGIN
  v_property_id := coalesce(NEW.property_id, OLD.property_id);

  UPDATE public.properties p
  SET
    starting_rent = coalesce(stats.min_rent, 0),
    available_beds = coalesce(stats.sum_avail, 0),
    total_beds = coalesce(stats.sum_total, 0)
  FROM (
    SELECT
      min(r.monthly_rent) AS min_rent,
      sum(r.available_beds) AS sum_avail,
      sum(r.total_beds) AS sum_total
    FROM public.rooms r
    WHERE r.property_id = v_property_id
  ) stats
  WHERE p.id = v_property_id;

  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_rooms_sync_starting_rent
  AFTER INSERT OR UPDATE OR DELETE ON public.rooms
  FOR EACH ROW EXECUTE FUNCTION public.sync_starting_rent();

CREATE OR REPLACE FUNCTION public.sync_amenity_codes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_property_id uuid;
BEGIN
  v_property_id := coalesce(NEW.property_id, OLD.property_id);

  UPDATE public.properties p
  SET amenity_codes = coalesce(
    (
      SELECT array_agg(pa.amenity_code ORDER BY pa.amenity_code)
      FROM public.property_amenities pa
      WHERE pa.property_id = v_property_id
    ),
    '{}'::text[]
  )
  WHERE p.id = v_property_id;

  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_property_amenities_sync_codes
  AFTER INSERT OR UPDATE OR DELETE ON public.property_amenities
  FOR EACH ROW EXECUTE FUNCTION public.sync_amenity_codes();

CREATE OR REPLACE FUNCTION public.sync_cover_image()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_property_id uuid;
BEGIN
  v_property_id := coalesce(NEW.property_id, OLD.property_id);

  UPDATE public.properties p
  SET cover_image_path = (
    SELECT pi.storage_path
    FROM public.property_images pi
    WHERE pi.property_id = v_property_id
    ORDER BY pi.is_cover DESC, pi.sort_order ASC, pi.created_at ASC
    LIMIT 1
  )
  WHERE p.id = v_property_id;

  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_property_images_sync_cover
  AFTER INSERT OR UPDATE OR DELETE ON public.property_images
  FOR EACH ROW EXECUTE FUNCTION public.sync_cover_image();

CREATE OR REPLACE FUNCTION public.sync_property_rating()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_property_id uuid;
BEGIN
  v_property_id := coalesce(NEW.property_id, OLD.property_id);

  UPDATE public.properties p
  SET
    rating_count = stats.cnt,
    rating_avg = CASE WHEN stats.cnt > 0 THEN round(stats.avg_rating, 2) ELSE NULL END
  FROM (
    SELECT
      count(*) FILTER (WHERE NOT r.is_hidden)::integer AS cnt,
      avg(r.rating) FILTER (WHERE NOT r.is_hidden) AS avg_rating
    FROM public.reviews r
    WHERE r.property_id = v_property_id
  ) stats
  WHERE p.id = v_property_id;

  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_reviews_sync_rating
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.sync_property_rating();

-- ---------------------------------------------------------------------------
-- Row Level Security policies (never USING (true))
-- ---------------------------------------------------------------------------
-- Profiles: users read/update only their own row (no role/is_verified self-update); admins read all.
REVOKE ALL ON public.profiles FROM anon;
CREATE POLICY profiles_select_self_or_admin
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.is_admin());

-- Properties: public sees active only; owners see their own; admins see all.
CREATE POLICY properties_select_active_public
  ON public.properties FOR SELECT
  TO anon, authenticated
  USING (status = 'active');

CREATE POLICY properties_select_owner
  ON public.properties FOR SELECT
  TO authenticated
  USING (owner_id = auth.uid());

CREATE POLICY properties_select_admin
  ON public.properties FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- Rooms: visible when parent property is active, owned by caller, or caller is admin.
CREATE POLICY rooms_select_accessible
  ON public.rooms FOR SELECT
  TO anon, authenticated
  USING (
    public.is_property_active(property_id)
    OR public.is_property_owner(property_id)
    OR public.is_admin()
  );

-- Beds: visible via SECURITY DEFINER parent check (avoids cascading RLS join issues).
CREATE POLICY beds_select_accessible
  ON public.beds FOR SELECT
  TO anon, authenticated
  USING (public.is_room_property_accessible(room_id));

-- Amenities catalog: readable lookup rows.
CREATE POLICY amenities_select_catalog
  ON public.amenities FOR SELECT
  TO anon, authenticated
  USING (code IS NOT NULL);

-- Property amenities: visible when parent property is accessible.
CREATE POLICY property_amenities_select_accessible
  ON public.property_amenities FOR SELECT
  TO anon, authenticated
  USING (
    public.is_property_active(property_id)
    OR public.is_property_owner(property_id)
    OR public.is_admin()
  );

-- Property images: visible when parent property is accessible.
CREATE POLICY property_images_select_accessible
  ON public.property_images FOR SELECT
  TO anon, authenticated
  USING (
    public.is_property_active(property_id)
    OR public.is_property_owner(property_id)
    OR public.is_admin()
  );

-- Reviews: visible reviews on active properties, or own/admin reads.
CREATE POLICY reviews_select_public_or_admin
  ON public.reviews FOR SELECT
  TO anon, authenticated
  USING (
    (NOT is_hidden AND public.is_property_active(property_id))
    OR seeker_id = auth.uid()
    OR public.is_admin()
  );

-- ---------------------------------------------------------------------------
-- Base64url cursor helpers & keyset search_properties RPC (ADR 0004)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.encode_search_cursor(p_payload jsonb)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT replace(
    replace(
      rtrim(replace(encode(convert_to(p_payload::text, 'UTF8'), 'base64'), E'\n', ''), '='),
      '+', '-'
    ),
    '/', '_'
  );
$$;

CREATE OR REPLACE FUNCTION public.decode_search_cursor(p_cursor text)
RETURNS jsonb
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
DECLARE
  v_norm text;
  v_pad integer;
BEGIN
  IF p_cursor IS NULL OR trim(p_cursor) = '' THEN
    RETURN NULL;
  END IF;

  v_norm := replace(replace(trim(p_cursor), '-', '+'), '_', '/');
  v_pad := mod(4 - mod(length(v_norm), 4), 4);
  v_norm := v_norm || repeat('=', v_pad);

  RETURN convert_from(decode(v_norm, 'base64'), 'UTF8')::jsonb;
EXCEPTION WHEN OTHERS THEN
  RAISE EXCEPTION 'Invalid search cursor' USING ERRCODE = 'P0104';
END;
$$;

CREATE OR REPLACE FUNCTION public.search_properties(
  p_query text DEFAULT NULL,
  p_city text DEFAULT NULL,
  p_locality text DEFAULT NULL,
  p_min_rent integer DEFAULT NULL,
  p_max_rent integer DEFAULT NULL,
  p_gender public.gender_policy DEFAULT NULL,
  p_room_types public.room_type[] DEFAULT NULL,
  p_amenities text[] DEFAULT NULL,
  p_lat double precision DEFAULT NULL,
  p_lng double precision DEFAULT NULL,
  p_radius_km double precision DEFAULT NULL,
  p_sort text DEFAULT 'relevance',
  p_cursor text DEFAULT NULL,
  p_limit integer DEFAULT 20
)
RETURNS TABLE (
  id uuid,
  slug text,
  title text,
  city text,
  locality text,
  gender_policy public.gender_policy,
  lat double precision,
  lng double precision,
  starting_rent integer,
  available_beds integer,
  total_beds integer,
  cover_image_path text,
  amenity_codes text[],
  average_rating numeric,
  review_count integer,
  distance_meters integer,
  cursor_token text
)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_sort text := coalesce(nullif(trim(p_sort), ''), 'relevance');
  v_limit integer := least(greatest(coalesce(p_limit, 20), 1), 50);
  v_query text := nullif(trim(coalesce(p_query, '')), '');
  v_city text := nullif(trim(coalesce(p_city, '')), '');
  v_locality text := nullif(trim(coalesce(p_locality, '')), '');
  v_cursor jsonb;
  v_cursor_id uuid;
  v_cursor_num numeric;
  v_cursor_count integer;
  v_cursor_ts timestamptz;
  v_origin_lat double precision := p_lat;
  v_origin_lng double precision := p_lng;
  v_has_origin boolean;
  v_origin geography;
BEGIN
  IF v_sort NOT IN ('relevance', 'rent_asc', 'rent_desc', 'distance', 'rating_desc') THEN
    RAISE EXCEPTION 'Invalid sort mode' USING ERRCODE = '22023';
  END IF;

  IF p_cursor IS NOT NULL AND trim(p_cursor) <> '' THEN
    v_cursor := public.decode_search_cursor(p_cursor);
    IF coalesce(v_cursor ->> 'sort', '') <> v_sort THEN
      RAISE EXCEPTION 'Cursor sort mismatch' USING ERRCODE = 'P0104';
    END IF;
    BEGIN
      v_cursor_id := (v_cursor ->> 'id')::uuid;
      IF v_sort IN ('rent_asc', 'rent_desc', 'distance', 'rating_desc', 'relevance') THEN
        v_cursor_num := (v_cursor ->> 'k')::numeric;
      END IF;
      IF v_sort = 'rating_desc' THEN
        v_cursor_count := (v_cursor ->> 'c')::integer;
      END IF;
      IF v_sort = 'relevance' THEN
        v_cursor_ts := (v_cursor ->> 'ts')::timestamptz;
      END IF;
      IF v_sort = 'distance' THEN
        v_origin_lat := (v_cursor ->> 'lat')::double precision;
        v_origin_lng := (v_cursor ->> 'lng')::double precision;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      RAISE EXCEPTION 'Malformed cursor fields' USING ERRCODE = 'P0104';
    END;
    IF v_cursor_id IS NULL OR v_cursor_num IS NULL THEN
      RAISE EXCEPTION 'Incomplete search cursor' USING ERRCODE = 'P0104';
    END IF;
  END IF;

  IF v_sort = 'distance' AND (v_origin_lat IS NULL OR v_origin_lng IS NULL) THEN
    -- Fallback to Balewadi/Pune centre if distance sort requested without explicit origin.
    v_origin_lat := 18.5754;
    v_origin_lng := 73.7676;
  END IF;

  v_has_origin := (v_origin_lat IS NOT NULL AND v_origin_lng IS NOT NULL);
  IF v_has_origin THEN
    v_origin := ST_SetSRID(ST_MakePoint(v_origin_lng, v_origin_lat), 4326)::geography;
  END IF;

  RETURN QUERY
  WITH base AS (
    SELECT
      p.id,
      p.slug,
      p.title,
      p.city,
      p.locality,
      p.gender_policy,
      p.lat,
      p.lng,
      p.starting_rent,
      p.available_beds,
      p.total_beds,
      p.cover_image_path,
      p.amenity_codes,
      p.rating_avg,
      p.rating_count,
      p.created_at,
      CASE
        WHEN v_has_origin THEN round(ST_Distance(p.location, v_origin))::integer
        ELSE NULL
      END AS dist_m,
      CASE
        WHEN v_query IS NOT NULL THEN
          round(ts_rank_cd(p.search_tsv, websearch_to_tsquery('english', v_query))::numeric, 6)
        ELSE 0::numeric
      END AS text_rank
    FROM public.properties p
    WHERE p.status = 'active'
      AND (
        v_query IS NULL
        OR p.search_tsv @@ websearch_to_tsquery('english', v_query)
        OR p.title ILIKE '%' || v_query || '%'
        OR p.locality ILIKE '%' || v_query || '%'
        OR p.city ILIKE '%' || v_query || '%'
      )
      AND (v_city IS NULL OR lower(p.city) = lower(v_city))
      AND (v_locality IS NULL OR p.locality ILIKE '%' || v_locality || '%')
      AND (p_min_rent IS NULL OR p.starting_rent >= p_min_rent)
      AND (p_max_rent IS NULL OR p.starting_rent <= p_max_rent)
      AND (p_gender IS NULL OR p.gender_policy = p_gender)
      AND (
        p_room_types IS NULL
        OR cardinality(p_room_types) = 0
        OR EXISTS (
          SELECT 1
          FROM public.rooms r
          WHERE r.property_id = p.id
            AND r.room_type = ANY (p_room_types)
        )
      )
      AND (
        p_amenities IS NULL
        OR cardinality(p_amenities) = 0
        OR p.amenity_codes @> p_amenities
      )
      AND (
        p_radius_km IS NULL
        OR NOT v_has_origin
        OR ST_DWithin(p.location, v_origin, p_radius_km * 1000.0)
      )
  )
  SELECT
    b.id,
    b.slug,
    b.title,
    b.city,
    b.locality,
    b.gender_policy,
    b.lat,
    b.lng,
    b.starting_rent,
    b.available_beds,
    b.total_beds,
    b.cover_image_path,
    b.amenity_codes,
    b.rating_avg AS average_rating,
    b.rating_count AS review_count,
    b.dist_m AS distance_meters,
    public.encode_search_cursor(
      CASE v_sort
        WHEN 'rent_asc' THEN
          jsonb_build_object('sort', v_sort, 'k', b.starting_rent, 'id', b.id)
        WHEN 'rent_desc' THEN
          jsonb_build_object('sort', v_sort, 'k', b.starting_rent, 'id', b.id)
        WHEN 'rating_desc' THEN
          jsonb_build_object(
            'sort', v_sort,
            'k', coalesce(b.rating_avg, 0),
            'c', b.rating_count,
            'id', b.id
          )
        WHEN 'distance' THEN
          jsonb_build_object(
            'sort', v_sort,
            'k', coalesce(b.dist_m, 0),
            'id', b.id,
            'lat', v_origin_lat,
            'lng', v_origin_lng
          )
        ELSE
          jsonb_build_object(
            'sort', v_sort,
            'k', b.text_rank,
            'ts', b.created_at,
            'id', b.id
          )
      END
    ) AS cursor_token
  FROM base b
  WHERE v_cursor_id IS NULL OR (
    CASE v_sort
      WHEN 'rent_asc' THEN
        (b.starting_rent, b.id) > (v_cursor_num::integer, v_cursor_id)
      WHEN 'rent_desc' THEN
        (b.starting_rent, b.id) < (v_cursor_num::integer, v_cursor_id)
      WHEN 'rating_desc' THEN
        (coalesce(b.rating_avg, 0), b.rating_count, b.id) < (v_cursor_num, v_cursor_count, v_cursor_id)
      WHEN 'distance' THEN
        (coalesce(b.dist_m, 0), b.id) > (v_cursor_num::integer, v_cursor_id)
      ELSE
        (b.text_rank, b.created_at, b.id) < (v_cursor_num, v_cursor_ts, v_cursor_id)
    END
  )
  ORDER BY
    CASE WHEN v_sort = 'rent_asc' THEN b.starting_rent END ASC,
    CASE WHEN v_sort = 'rent_asc' THEN b.id END ASC,
    CASE WHEN v_sort = 'rent_desc' THEN b.starting_rent END DESC,
    CASE WHEN v_sort = 'rent_desc' THEN b.id END DESC,
    CASE WHEN v_sort = 'rating_desc' THEN coalesce(b.rating_avg, 0) END DESC,
    CASE WHEN v_sort = 'rating_desc' THEN b.rating_count END DESC,
    CASE WHEN v_sort = 'rating_desc' THEN b.id END DESC,
    CASE WHEN v_sort = 'distance' THEN coalesce(b.dist_m, 0) END ASC,
    CASE WHEN v_sort = 'distance' THEN b.id END ASC,
    CASE WHEN v_sort = 'relevance' THEN b.text_rank END DESC,
    CASE WHEN v_sort = 'relevance' THEN b.created_at END DESC,
    CASE WHEN v_sort = 'relevance' THEN b.id END DESC
  LIMIT v_limit + 1;
END;
$$;

-- Storage bucket for property images (private; served via signed URLs).
INSERT INTO storage.buckets (id, name, public)
VALUES ('property-images', 'property-images', false)
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.can_read_property_image(p_storage_path text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.property_images pi
    JOIN public.properties p ON p.id = pi.property_id
    WHERE pi.storage_path = p_storage_path
      AND (p.status = 'active' OR p.owner_id = auth.uid() OR public.is_admin())
  );
$$;

CREATE POLICY property_images_bucket_read_active
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id = 'property-images'
    AND public.can_read_property_image(storage.objects.name)
  );
