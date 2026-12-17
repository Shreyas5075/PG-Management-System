BEGIN;

SELECT plan(19);

-- 1. Verify RLS is enabled on every public table in Feature 1.
SELECT ok(
  (SELECT count(*) = 8 FROM pg_class c
   JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public'
     AND c.relname IN ('profiles', 'properties', 'rooms', 'beds', 'amenities', 'property_amenities', 'property_images', 'reviews')
     AND c.relrowsecurity = true),
  'RLS must be enabled on all 8 Feature 1 tables'
);

-- 2. Trigger-computed read models on launch property & unrated property.
SELECT is(
  (SELECT starting_rent FROM public.properties WHERE slug = 'shree-swami-samarth-krupa-boys-pg-balewadi'),
  8500,
  'sync_starting_rent sets cheapest room rent on Balewadi PG'
);

SELECT is(
  (SELECT available_beds FROM public.properties WHERE slug = 'shree-swami-samarth-krupa-boys-pg-balewadi'),
  4,
  'sync_starting_rent sums available beds across rooms'
);

SELECT ok(
  (SELECT amenity_codes @> ARRAY['wifi', 'food', 'ac']::text[] FROM public.properties WHERE slug = 'shree-swami-samarth-krupa-boys-pg-balewadi'),
  'sync_amenity_codes keeps denormalised amenity array in sync'
);

SELECT is(
  (SELECT rating_avg FROM public.properties WHERE slug = 'viman-nagar-colive-studio-pg'),
  NULL::numeric,
  'Unrated property stores NULL rating_avg instead of 0.0'
);

SELECT is(
  (SELECT rating_count FROM public.properties WHERE slug = 'bandra-pali-executive-boys-stay'),
  1,
  'Hidden review does not count towards rating_count'
);

-- 3. Public (anon) RLS tests — positive & negative.
SET LOCAL ROLE anon;

SELECT is(
  (SELECT count(*)::integer FROM public.properties),
  10,
  'anon sees only the 10 active properties'
);

SELECT is(
  (SELECT count(*)::integer FROM public.properties WHERE status <> 'active'),
  0,
  'anon cannot read draft/pending/suspended properties'
);

SELECT is(
  (SELECT count(*)::integer FROM public.rooms WHERE property_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa11'),
  0,
  'anon gets 0 rows for rooms belonging to draft property'
);

SELECT is(
  (SELECT count(*)::integer FROM public.beds WHERE room_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb1101'),
  0,
  'anon gets 0 rows for beds belonging to draft property'
);

SELECT is(
  (SELECT count(*)::integer FROM public.property_images WHERE property_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa11'),
  0,
  'anon gets 0 rows for images belonging to draft property'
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
  'anon is denied direct SELECT on profiles (owner phone protection)'
);

SELECT is(
  (SELECT count(*)::integer FROM public.get_property_owner_card('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01')),
  1,
  'get_property_owner_card returns owner badge for active property without exposing phone'
);

SELECT is(
  (SELECT count(*)::integer FROM public.get_property_owner_card('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa11')),
  0,
  'get_property_owner_card returns 0 rows for draft property to anon'
);

-- 4. Authenticated owner / seeker RLS tests.
RESET ROLE;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111111101","role":"authenticated"}';

SELECT is(
  (SELECT count(*)::integer FROM public.properties WHERE status = 'draft'),
  1,
  'owner sees their own draft property'
);

SELECT is(
  (SELECT count(*)::integer FROM public.profiles WHERE id <> '11111111-1111-4111-8111-111111111101'),
  0,
  'non-admin authenticated user cannot read other users profiles or phone numbers'
);

-- 5. Keyset search function: filters, pagination stability, and invalid cursor guard.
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
  'search_properties filters city + gender + ANDed amenities'
);

SELECT throws_ok(
  $$ SELECT * FROM public.search_properties(p_sort => 'rent_asc', p_cursor => 'not-valid-base64!') $$,
  'P0104',
  NULL,
  'corrupt search cursor raises P0104 (INVALID_CURSOR)'
);

SELECT * FROM finish();

ROLLBACK;
