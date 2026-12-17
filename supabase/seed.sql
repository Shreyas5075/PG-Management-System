-- Seed data for Shree Swami Samarth Krupa PG Services (SSSK-PG):
-- 3 active SSSK-PG wings in Balewadi & Baner, Pune + 1 draft Hinjewadi wing
-- with room numbers, individual beds, included PG services, and guest reviews.

-- ---------------------------------------------------------------------------
-- 1. Amenities catalog
-- ---------------------------------------------------------------------------
INSERT INTO public.amenities (code, label_key, category, sort_order) VALUES
  ('wifi', 'amenities.wifi', 'essentials', 1),
  ('food', 'amenities.food', 'food', 2),
  ('laundry', 'amenities.laundry', 'essentials', 3),
  ('ac', 'amenities.ac', 'comfort', 4),
  ('power_backup', 'amenities.power_backup', 'essentials', 5),
  ('ro_water', 'amenities.ro_water', 'essentials', 6),
  ('cctv', 'amenities.cctv', 'safety', 7),
  ('housekeeping', 'amenities.housekeeping', 'essentials', 8),
  ('parking', 'amenities.parking', 'comfort', 9),
  ('fridge', 'amenities.fridge', 'comfort', 10),
  ('washing_machine', 'amenities.washing_machine', 'essentials', 11),
  ('study_table', 'amenities.study_table', 'comfort', 12)
ON CONFLICT (code) DO UPDATE
SET label_key = EXCLUDED.label_key,
    category = EXCLUDED.category,
    sort_order = EXCLUDED.sort_order;

-- ---------------------------------------------------------------------------
-- 2. Seed users & profiles (SSSK-PG Management + resident reviewers)
-- ---------------------------------------------------------------------------
INSERT INTO auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) VALUES
  (
    '11111111-1111-4111-8111-111111111111',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'management@sssk-pg.test',
    crypt('SeedOnlyNotForLogin!1', gen_salt('bf')),
    now(), '{"provider":"google","providers":["google"]}', '{"full_name":"Shree Swami Samarth Krupa PG Management"}', now(), now()
  ),
  (
    '22222222-2222-4222-8222-222222222201',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'rohan.sharma@sssk-pg.test',
    crypt('SeedOnlyNotForLogin!1', gen_salt('bf')),
    now(), '{"provider":"google","providers":["google"]}', '{"full_name":"Rohan Sharma"}', now(), now()
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'prathamesh.n@sssk-pg.test',
    crypt('SeedOnlyNotForLogin!1', gen_salt('bf')),
    now(), '{"provider":"google","providers":["google"]}', '{"full_name":"Prathamesh Nair"}', now(), now()
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'sneha.patil@sssk-pg.test',
    crypt('SeedOnlyNotForLogin!1', gen_salt('bf')),
    now(), '{"provider":"google","providers":["google"]}', '{"full_name":"Sneha Patil"}', now(), now()
  )
ON CONFLICT (id) DO NOTHING;

UPDATE public.profiles
SET role = 'owner',
    is_verified = true,
    avg_response_minutes = 15,
    phone = '+919822000001'
WHERE id = '11111111-1111-4111-8111-111111111111';

-- ---------------------------------------------------------------------------
-- 3. SSSK-PG Wings (3 active + 1 draft for negative security verification)
-- ---------------------------------------------------------------------------
INSERT INTO public.properties (
  id, owner_id, slug, branch_label, is_flagship, title, description,
  address_line, city, locality, pincode, gender_policy, lat, lng, status,
  gate_closing_time, visitors_allowed, smoking_allowed, alcohol_allowed, non_veg_allowed, notice_period_days,
  nearby_landmarks, created_at
) VALUES
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', '11111111-1111-4111-8111-111111111111',
    'shree-swami-samarth-krupa-boys-pg-balewadi', 'Boys Wing · Balewadi High Street', true,
    'Shree Swami Samarth Krupa Boys PG — Balewadi High Street',
    'Our flagship boys paying guest residence off Balewadi High Street with airy rooms, personal lockable wardrobes, study tables, home-cooked Maharashtrian meals, daily housekeeping, and biometric gate access.',
    'Plot 14, Lane 2, Behind Balewadi High Street, Balewadi, Pune', 'Pune', 'Balewadi', '411045', 'male', 18.5754, 73.7676, 'active',
    '11:00 PM', true, false, false, true, 30,
    '[{"name":"Balewadi High Street","distanceText":"200 m (2 min walk)","category":"dining"},{"name":"Cummins India Office Campus","distanceText":"450 m (5 min walk)","category":"tech_park"},{"name":"Balewadi Phata Bus Stop","distanceText":"600 m (7 min walk)","category":"transit"},{"name":"Hinjewadi Phase 1 IT Park","distanceText":"5.8 km (12 min ride)","category":"tech_park"}]'::jsonb,
    '2026-10-01T10:00:00Z'
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', '11111111-1111-4111-8111-111111111111',
    'shree-swami-samarth-krupa-girls-wing-balewadi', 'Girls Wing · Balewadi Annex', false,
    'Shree Swami Samarth Krupa Girls Wing — Balewadi Annex',
    'Dedicated women-only building of Shree Swami Samarth Krupa PG Services 350 m from Balewadi High Street, with live-in lady warden, biometric entry, attached washrooms, and home-style veg/non-veg dining.',
    'Samrudhi Residency, Survey 42, Balewadi Annex, Pune', 'Pune', 'Balewadi', '411045', 'female', 18.5731, 73.7652, 'active',
    '10:30 PM', false, false, false, true, 30,
    '[{"name":"Balewadi High Street","distanceText":"350 m (4 min walk)","category":"dining"},{"name":"Cummins India Office Campus","distanceText":"600 m (7 min walk)","category":"tech_park"}]'::jsonb,
    '2026-10-08T10:00:00Z'
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', '11111111-1111-4111-8111-111111111111',
    'shree-swami-samarth-krupa-studio-baner', 'Studio Wing · Baner Link Rd', false,
    'Shree Swami Samarth Krupa Co-Ed Studio Wing — Baner',
    'Newly launched private AC studio floors for working professionals and interns on Baner Link Road with pantry fridge, fiber Wi-Fi, weekly housekeeping, and zero gate curfew.',
    'Plot 7, Baner–Balewadi Link Road, Baner, Pune', 'Pune', 'Baner', '411045', 'coed', 18.5678, 73.7764, 'active',
    NULL, true, false, false, true, 30,
    '[{"name":"Baner High Street & Pancard Club Rd","distanceText":"400 m (4 min walk)","category":"dining"},{"name":"Nanospace IT Park","distanceText":"900 m (4 min ride)","category":"tech_park"}]'::jsonb,
    '2026-12-01T10:00:00Z'
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa99', '11111111-1111-4111-8111-111111111111',
    'baner-link-road-new-boys-pg-draft', 'Upcoming Hinjewadi Wing (Draft)', false,
    'Shree Swami Samarth Krupa PG — Hinjewadi Upcoming Draft',
    'Draft wing hidden from public visitors until rooms are opened.',
    'Phase 1 Road, Hinjewadi, Pune', 'Pune', 'Hinjewadi', '411057', 'male', 18.5912, 73.7389, 'draft',
    '11:00 PM', false, false, false, true, 30,
    '[]'::jsonb,
    '2026-12-15T10:00:00Z'
  )
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 4. Rooms (sync_starting_rent trigger computes PG totals automatically)
-- ---------------------------------------------------------------------------
INSERT INTO public.rooms (id, property_id, room_number, room_type, monthly_rent, security_deposit, total_beds, available_beds, has_ac, has_attached_bathroom, floor) VALUES
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0101', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', '101', 'single', 13500, 20000, 1, 1, true, true, 1),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0102', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', '102', 'double', 10500, 15000, 2, 1, true, true, 1),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0103', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', '201', 'double', 9500, 14000, 2, 1, false, true, 2),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0104', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', '202', 'triple', 8500, 12000, 3, 2, false, false, 2),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0201', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', 'G-101', 'single', 14000, 20000, 1, 0, true, true, 1),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0202', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', 'G-102', 'double', 10800, 15000, 2, 1, true, true, 1),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0203', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', 'G-201', 'triple', 9000, 12000, 3, 2, false, true, 2),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0301', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'S-101', 'single', 16500, 25000, 1, 1, true, true, 1),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0302', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'S-102', 'double', 12000, 18000, 2, 2, true, true, 1),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb9901', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa99', 'D-101', 'double', 8000, 10000, 2, 2, false, true, 1)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 5. Individual Bed Slots (trigger keeps room available_beds/total_beds synced)
-- ---------------------------------------------------------------------------
INSERT INTO public.beds (room_id, bed_label, is_occupied) VALUES
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0101', '101-A', false),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0102', '102-A', false),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0102', '102-B', true),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0103', '201-A', false),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0103', '201-B', true),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0104', '202-A', false),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0104', '202-B', false),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0104', '202-C', true),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0201', 'G-101-A', true),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0202', 'G-102-A', false),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0202', 'G-102-B', true),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0203', 'G-201-A', false),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0203', 'G-201-B', false),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0203', 'G-201-C', true),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0301', 'S-101-A', false),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0302', 'S-102-A', false),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0302', 'S-102-B', false),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb9901', 'D-101-A', false),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb9901', 'D-101-B', false)
ON CONFLICT (room_id, bed_label) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 6. Property Amenities & Included PG Services
-- ---------------------------------------------------------------------------
INSERT INTO public.property_amenities (property_id, amenity_code) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'wifi'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'food'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'laundry'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'ac'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'power_backup'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'ro_water'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'cctv'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'housekeeping'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'parking'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'washing_machine'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'study_table'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', 'wifi'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', 'food'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', 'laundry'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', 'ac'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', 'ro_water'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', 'cctv'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', 'housekeeping'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'wifi'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'ac'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'power_backup'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'ro_water'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'cctv'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'housekeeping'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'parking'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'fridge')
ON CONFLICT (property_id, amenity_code) DO NOTHING;

INSERT INTO public.property_services (property_id, code, category, title, description, timing, included_in_rent, sort_order) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'meals_tiffin', 'meals', 'Home-Style Maharashtrian Meals', 'Freshly cooked breakfast & dinner Monday–Saturday plus Sunday lunch prepared in our in-house kitchen.', 'Breakfast 8:00–9:30 AM · Dinner 8:00–9:45 PM', true, 1),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'fiber_wifi', 'connectivity', 'High-Speed Dual-Band Fiber Wi-Fi', '150 Mbps broadband with dedicated mesh routers on every floor for uninterrupted work-from-home calls.', '24×7 uptime with inverter backup', true, 2),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'daily_housekeeping', 'housekeeping', 'Daily Housekeeping & Linen Care', 'Rooms swept & mopped daily, common areas sanitized, and weekly bedsheet change included.', '10:00 AM – 1:30 PM daily', true, 3),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'laundry_machine', 'housekeeping', 'Automatic Washing Machine & Ironing', 'Front-load washing machines on the utility terrace with covered drying racks and ironing counter.', '6:30 AM – 10:00 PM', true, 4),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'ro_drinking_water', 'utilities', 'RO + UV Chilled Drinking Water', 'Purified drinking water dispensers on every floor plus solar + electric geyser hot water.', '24×7 available', true, 5),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'security_cctv', 'safety', 'Biometric Gate, CCTV & Live-in Caretaker', '24×7 corridor and entrance CCTV monitoring, biometric resident access, and on-site caretaker.', '24×7 active security', true, 6),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', 'meals_tiffin', 'meals', 'Home-Style Maharashtrian Meals', 'Freshly cooked breakfast & dinner Monday–Saturday plus Sunday lunch with separate veg counter.', 'Breakfast 8:00–9:30 AM · Dinner 8:00–9:45 PM', true, 1),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', 'security_cctv', 'safety', 'Biometric Entry & Live-in Lady Warden', '24×7 CCTV coverage, biometric gate access, and on-site lady warden support.', '24×7 active security', true, 2),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'meals_tiffin', 'meals', 'Optional Daily Tiffin Subscription', 'Add home-style breakfast & dinner tiffin delivered from our Balewadi kitchen anytime.', 'Breakfast 8:00–9:30 AM · Dinner 8:00–9:45 PM', false, 1),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'fiber_wifi', 'connectivity', 'High-Speed Dual-Band Fiber Wi-Fi', '150 Mbps broadband with dedicated mesh routers on every floor.', '24×7 uptime with inverter backup', true, 2)
ON CONFLICT (property_id, code) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 7. Property Images & Guest Reviews
-- ---------------------------------------------------------------------------
INSERT INTO public.property_images (id, property_id, storage_path, sort_order, is_cover) VALUES
  ('cccccccc-cccc-4ccc-8ccc-cccccccc0101', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', '/images/pgs/balewadi-cover.svg', 0, true),
  ('cccccccc-cccc-4ccc-8ccc-cccccccc0102', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', '/images/pgs/balewadi-room.svg', 1, false),
  ('cccccccc-cccc-4ccc-8ccc-cccccccc0201', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', '/images/pgs/kothrud-cover.svg', 0, true),
  ('cccccccc-cccc-4ccc-8ccc-cccccccc0301', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', '/images/pgs/hinjewadi-cover.svg', 0, true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.reviews (id, property_id, seeker_id, author_display_name, rating, comment, is_hidden, created_at) VALUES
  ('dddddddd-dddd-4ddd-8ddd-dddddddd0101', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', '22222222-2222-4222-8222-222222222201', 'Rohan S.', 5, 'Clean rooms right off Balewadi High Street. Homemade poha and chapatis are consistent and Wi-Fi never dropped during WFH.', false, '2026-11-12T09:30:00Z'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddd0102', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', '22222222-2222-4222-8222-222222222202', 'Prathamesh N.', 4, 'Good double sharing room and attentive caretaker. Two-wheeler parking is covered and convenient.', false, '2026-10-28T16:15:00Z'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddd0201', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', '22222222-2222-4222-8222-222222222203', 'Sneha P.', 5, 'Biometric entry and live-in warden make Balewadi Annex feel completely safe. Food quality is warm and home-style.', false, '2026-11-08T13:40:00Z'),
  -- Hidden review tests moderation & exclusion from public rating_avg
  ('dddddddd-dddd-4ddd-8ddd-dddddddd0202', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', '22222222-2222-4222-8222-222222222201', 'Hidden Test', 1, 'Moderated spam review.', true, '2026-10-02T10:00:00Z')
ON CONFLICT (id) DO NOTHING;
