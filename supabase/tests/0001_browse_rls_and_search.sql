BEGIN;

SELECT plan(20);

-- 1. Verify RLS is enabled on every public table in Feature 1 + SSSK-PG extension.
SELECT ok(
  (SELECT count(*) = 9 FROM pg_class c
   JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public'
     AND c.relname IN ('profiles', 'properties', 'rooms', 'beds', 'amenities', 'property_amenities', 'property_images', 'property_services', 'reviews')
     AND c.relrowsecurity = true),
  'RLS must be enabled on all 9 Feature 1 tables'
);

-- 2. Trigger-computed read models on flagship Boys Wing & unrated Studio Wing.
SELECT is(
  (SELECT starting_rent FROM public.properties WHERE slug = 'shree-swami-samarth-krupa-boys-pg-balewadi'),
  8500,
  'sync_starting_rent sets cheapest room rent on Balewadi Boys Wing'
);

SELECT is(
  (SELECT available_beds FROM public.properties WHERE slug = 'shree-swami-samarth-krupa-boys-pg-balewadi'),
  5,
  'sync_room_bed_counts and sync_starting_rent sum 5 free beds on Balewadi Boys Wing'
);

SELECT ok(
  (SELECT amenity_codes @> ARRAY['wifi', 'food', 'ac']::text[] FROM public.properties WHERE slug = 'shree-swami-samarth-krupa-boys-pg-balewadi'),
  'sync_amenity_codes keeps denormalised amenity array in sync'
);

SELECT is(
  (SELECT rating_avg FROM public.properties WHERE slug = 'shree-swami-samarth-krupa-studio-baner'),
  NULL::numeric,
  'Unrated Baner Studio Wing stores NULL rating_avg instead of 0.0'
);

SELECT is(
  (SELECT rating_count FROM public.properties WHERE slug = 'shree-swami-samarth-krupa-girls-wing-balewadi'),
  1,
  'Hidden review does not count towards rating_count on Girls Wing'
);

-- 3. Public (anon) RLS tests — positive & negative.
SET LOCAL ROLE anon;

SELECT is(
  (SELECT count(*)::integer FROM public.properties),
  3,
  'anon sees only the 3 active SSSK-PG wings'
);

SELECT is(
  (SELECT count(*)::integer FROM public.properties WHERE status <> 'active'),
  0,
  'anon cannot read draft/pending/suspended wings'
);

SELECT is(
  (SELECT count(*)::integer FROM public.rooms WHERE property_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa99'),
  0,
  'anon gets 0 rows for rooms belonging to draft wing'
);

SELECT is(
  (SELECT count(*)::integer FROM public.beds WHERE room_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb9901'),
  0,
  'anon gets 0 rows for beds belonging to draft wing'
);

SELECT is(
  (SELECT count(*)::integer FROM public.property_images WHERE property_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa99'),
  0,
  'anon gets 0 rows for images belonging to draft wing'
);

SELECT is(
  (SELECT count(*)::integer FROM public.property_services WHERE property_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa99'),
  0,
  'anon gets 0 rows for services belonging to draft wing'
);

SELECT is(
  (SELECT count(*)::integer FROM public.reviews WHERE is_hidden = true),
  0,
  'anon never sees hidden reviews'
);

SELECT throws_ok(
  $$ SELECT phone FROM public.profiles LIMIT 1 $$,
  '42501',
  NULL,
  'anon is denied direct SELECT on profiles (management phone protection)'
);

SELECT is(
  (SELECT count(*)::integer FROM public.get_property_owner_card('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01')),
  1,
  'get_property_owner_card returns management badge for active wing without exposing phone'
);

SELECT is(
  (SELECT count(*)::integer FROM public.get_property_owner_card('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa99')),
  0,
  'get_property_owner_card returns 0 rows for draft wing to anon'
);

-- 4. Authenticated owner / seeker RLS tests.
RESET ROLE;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}';

SELECT is(
  (SELECT count(*)::integer FROM public.properties WHERE status = 'draft'),
  1,
  'SSSK-PG management sees its own draft wing'
);

SELECT is(
  (SELECT count(*)::integer FROM public.profiles WHERE id <> '11111111-1111-4111-8111-111111111111'),
  0,
  'non-admin authenticated user cannot read other users profiles or phone numbers'
);

-- 5. Keyset search function: filters and invalid cursor guard.
SET LOCAL ROLE anon;

SELECT is(
  (SELECT count(*)::integer FROM public.search_properties(
    p_city => 'Pune',
    p_gender => 'male',
    p_amenities => ARRAY['wifi', 'food', 'ac']::text[],
    p_sort => 'rent_asc',
    p_limit => 10
  )),
  1,
  'search_properties filters active SSSK-PG wing cleanly'
);

SELECT throws_ok(
  $$ SELECT * FROM public.search_properties(p_sort => 'rent_asc', p_cursor => 'not-valid-base64!') $$,
  'P0104',
  NULL,
  'corrupt search cursor raises P0104 (INVALID_CURSOR)'
);

SELECT * FROM finish();

ROLLBACK;
