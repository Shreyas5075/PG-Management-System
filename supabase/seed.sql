-- Seed data for Feature 1: 10 active Pune & Mumbai PGs (launch property on
-- Balewadi High Street, Pune) + 1 draft listing + amenities + rooms + beds +
-- images + reviews.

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
-- 2. Seed users & profiles (owners + guest reviewers)
-- ---------------------------------------------------------------------------
INSERT INTO auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'rajesh.kulkarni@sssk-pg.test',
    crypt('SeedOnlyNotForLogin!1', gen_salt('bf')),
    now(), '{"provider":"google","providers":["google"]}', '{"full_name":"Rajesh Kulkarni"}', now(), now()
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'sunita.deshmukh@sssk-pg.test',
    crypt('SeedOnlyNotForLogin!1', gen_salt('bf')),
    now(), '{"provider":"google","providers":["google"]}', '{"full_name":"Sunita Deshmukh"}', now(), now()
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'vikram.patil@sssk-pg.test',
    crypt('SeedOnlyNotForLogin!1', gen_salt('bf')),
    now(), '{"provider":"google","providers":["google"]}', '{"full_name":"Vikram Patil"}', now(), now()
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
    'authenticated', 'authenticated', 'aditi.joshi@sssk-pg.test',
    crypt('SeedOnlyNotForLogin!1', gen_salt('bf')),
    now(), '{"provider":"google","providers":["google"]}', '{"full_name":"Aditi Joshi"}', now(), now()
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'prathamesh.nair@sssk-pg.test',
    crypt('SeedOnlyNotForLogin!1', gen_salt('bf')),
    now(), '{"provider":"google","providers":["google"]}', '{"full_name":"Prathamesh Nair"}', now(), now()
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, full_name, phone, is_verified, avg_response_minutes) VALUES
  ('11111111-1111-4111-8111-111111111101', 'owner', 'Rajesh Kulkarni', '+919822011101', true, 25),
  ('11111111-1111-4111-8111-111111111102', 'owner', 'Sunita Deshmukh', '+919822011102', true, 30),
  ('11111111-1111-4111-8111-111111111103', 'owner', 'Vikram Patil', '+919820011103', true, 40),
  ('22222222-2222-4222-8222-222222222201', 'seeker', 'Rohan Sharma', '+919765022201', false, NULL),
  ('22222222-2222-4222-8222-222222222202', 'seeker', 'Aditi Joshi', '+919765022202', false, NULL),
  ('22222222-2222-4222-8222-222222222203', 'seeker', 'Prathamesh Nair', '+919765022203', false, NULL)
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    full_name = EXCLUDED.full_name,
    phone = EXCLUDED.phone,
    is_verified = EXCLUDED.is_verified,
    avg_response_minutes = EXCLUDED.avg_response_minutes;

-- ---------------------------------------------------------------------------
-- 3. Properties (Launch PG on Balewadi High Street + 9 Pune/Mumbai + 1 draft)
-- ---------------------------------------------------------------------------
INSERT INTO public.properties (
  id, owner_id, slug, title, description, address_line, city, locality, pincode,
  gender_policy, lat, lng, status, gate_closing_time, visitors_allowed,
  smoking_allowed, alcohol_allowed, non_veg_allowed, notice_period_days
) VALUES
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
    '11111111-1111-4111-8111-111111111101',
    'shree-swami-samarth-krupa-boys-pg-balewadi',
    'Shree Swami Samarth Krupa Boys PG',
    'Well-maintained boys PG steps away from Balewadi High Street tech offices, cafes, and Baner-Balewadi bus stops. Home-style Maharashtrian vegetarian & egg meals, high-speed dual-band Wi-Fi, daily housekeeping, and biometric main door.',
    'Plot 14, Near Cummins Campus, Balewadi High Street',
    'Pune', 'Balewadi High Street', '411045',
    'male', 18.5754, 73.7676, 'active', '23:00', true, false, false, true, 30
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02',
    '11111111-1111-4111-8111-111111111101',
    'sai-krupa-executive-boys-pg-hinjewadi',
    'Sai Krupa Executive Boys PG',
    'Walkable to Infosys and Wipro campuses in Hinjewadi Phase 1. Quiet study desks, full DG power backup, two-wheeler parking, and tiffin-friendly pantry.',
    'Lane 3, Shivaji Chowk, Hinjewadi Phase 1',
    'Pune', 'Hinjewadi Phase 1', '411057',
    'male', 18.5913, 73.7389, 'active', '23:30', true, false, false, true, 30
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03',
    '11111111-1111-4111-8111-111111111102',
    'sahyadri-girls-residency-kothrud',
    'Sahyadri Girls Residency',
    'Safe, homely girls hostel near Karve Statue and Vanaz Metro station in Kothrud. 24x7 female warden, CCTV on every floor, and nutritious homemade breakfast & dinner.',
    '22 Paud Road, Near Karve Statue, Kothrud',
    'Pune', 'Kothrud', '411038',
    'female', 18.5074, 73.8077, 'active', '22:00', false, false, false, false, 30
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa04',
    '11111111-1111-4111-8111-111111111102',
    'deccan-scholar-girls-pg-fc-road',
    'Deccan Scholar Girls PG',
    'Preferred by Fergusson College and COEP students. Peaceful reading zone, RO drinking water, washing machines, and walkable access to Deccan Gymkhana Metro.',
    '108 Model Colony, Off FC Road, Shivajinagar',
    'Pune', 'Shivajinagar', '411016',
    'female', 18.5284, 73.8386, 'active', '22:30', true, false, false, true, 30
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa05',
    '11111111-1111-4111-8111-111111111101',
    'viman-nagar-colive-studio-pg',
    'Viman Nagar Co-Live Studio PG',
    'Modern co-ed wing-separated PG near Symbiosis and Phoenix Marketcity. Newly opened floor with AC rooms, ergonomic study tables, and zero brokerage.',
    'Row House 7, Datta Mandir Chowk, Viman Nagar',
    'Pune', 'Viman Nagar', '411014',
    'coed', 18.5679, 73.9143, 'active', NULL, true, false, false, true, 30
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa06',
    '11111111-1111-4111-8111-111111111101',
    'kharadi-it-hub-mens-pg',
    'Kharadi IT Hub Mens PG',
    '500m from EON IT Park and World Trade Center Kharadi. Spacious triple and double sharing rooms with attached washrooms and laundry service.',
    'Survey 45, Tulaja Bhawani Nagar, Kharadi',
    'Pune', 'Kharadi', '411014',
    'male', 18.5515, 73.9348, 'active', '23:30', true, false, false, true, 15
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa07',
    '11111111-1111-4111-8111-111111111102',
    'powai-lakeview-ladies-hostel',
    'Powai Lakeview Ladies Hostel',
    'Bright, ventilated women-only rooms close to Hiranandani Gardens and IIT Bombay main gate. Includes high-speed fibre Wi-Fi, fridge, and housekeeping.',
    'B-402 Lakeview Enclave, Adi Shankaracharya Marg, Powai',
    'Mumbai', 'Powai', '400076',
    'female', 19.1176, 72.9060, 'active', '22:30', true, false, false, true, 30
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa08',
    '11111111-1111-4111-8111-111111111103',
    'andheri-west-metro-coed-pg',
    'Andheri West Metro Co-Ed PG',
    'Three minutes on foot from DN Nagar Metro Station. Separate wings for men and women, full AC rooms, power backup, and flexible monthly stay.',
    'Flat 201, Veera Desai Road, Andheri West',
    'Mumbai', 'Andheri West', '400053',
    'coed', 19.1297, 72.8333, 'active', NULL, true, false, false, true, 30
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa09',
    '11111111-1111-4111-8111-111111111103',
    'bandra-pali-executive-boys-stay',
    'Bandra Pali Executive Boys Stay',
    'Premium boys PG near Pali Hill and Carter Road with quick commute to BKC. Single and twin AC rooms, daily housekeeping, and biometric security.',
    '12 Chapel Road, Pali Naka, Bandra West',
    'Mumbai', 'Bandra West', '400050',
    'male', 19.0607, 72.8295, 'active', '23:59', true, false, false, true, 30
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa10',
    '11111111-1111-4111-8111-111111111103',
    'thane-hiranandani-girls-pg',
    'Thane Hiranandani Girls PG',
    'Freshly renovated girls PG in Hiranandani Estate near TCS Yantra Park. Quiet gated society, RO water, washing machine, and study desks.',
    'Tower C, Patlipada, Ghodbunder Road, Thane West',
    'Mumbai', 'Thane West', '400607',
    'female', 19.2535, 72.9781, 'active', '22:30', false, false, false, true, 30
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa11',
    '11111111-1111-4111-8111-111111111101',
    'baner-link-road-new-boys-pg-draft',
    'Baner Link Road New Boys PG',
    'Draft listing under preparation — must never be visible in public search or detail routes.',
    'Plot 88, Baner-Pashan Link Road, Baner',
    'Pune', 'Baner', '411045',
    'male', 18.5590, 73.7868, 'draft', '23:00', true, false, false, true, 30
  )
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 4. Rooms (triggers automatically compute starting_rent, available_beds, total_beds)
-- ---------------------------------------------------------------------------
INSERT INTO public.rooms (
  id, property_id, room_type, monthly_rent, security_deposit, total_beds, available_beds,
  has_ac, has_attached_bathroom, floor
) VALUES
  -- Launch property (Balewadi High Street): starting_rent = 8500, available = 4 / 10
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0101', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'triple', 8500, 15000, 6, 2, false, true, 1),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0102', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'double', 11000, 20000, 4, 2, true, true, 2),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0103', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'single', 16500, 25000, 2, 0, true, true, 3),

  -- Hinjewadi
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0201', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', 'triple', 7500, 12000, 6, 3, false, true, 1),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0202', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', 'double', 9500, 15000, 4, 1, true, true, 2),

  -- Kothrud
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0301', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'double', 9000, 15000, 6, 2, false, true, 1),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0302', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'single', 13500, 20000, 2, 1, true, true, 2),

  -- Shivajinagar
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0401', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa04', 'shared', 6800, 10000, 8, 3, false, false, 1),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0402', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa04', 'double', 9800, 15000, 4, 1, true, true, 2),

  -- Viman Nagar (unrated)
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0501', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa05', 'double', 12000, 20000, 6, 4, true, true, 2),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0502', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa05', 'single', 18000, 30000, 2, 1, true, true, 3),

  -- Kharadi
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0601', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa06', 'triple', 7800, 12000, 6, 2, false, true, 1),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0602', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa06', 'double', 10500, 18000, 4, 2, true, true, 2),

  -- Powai (Mumbai)
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0701', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa07', 'double', 14500, 25000, 4, 2, true, true, 4),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0702', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa07', 'single', 22000, 35000, 2, 1, true, true, 4),

  -- Andheri West (Mumbai)
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0801', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa08', 'triple', 12500, 20000, 6, 3, true, true, 2),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0802', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa08', 'double', 16000, 25000, 4, 1, true, true, 2),

  -- Bandra West (Mumbai)
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0901', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa09', 'double', 19000, 35000, 4, 1, true, true, 1),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0902', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa09', 'single', 27000, 50000, 2, 1, true, true, 2),

  -- Thane West (Mumbai, unrated)
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb1001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa10', 'triple', 9500, 15000, 6, 4, false, true, 3),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb1002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa10', 'double', 12500, 20000, 4, 2, true, true, 3),

  -- Draft PG room (should remain invisible publicly)
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb1101', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa11', 'double', 9000, 15000, 4, 4, true, true, 1)
ON CONFLICT (id) DO NOTHING;

-- Beds for launch property rooms
INSERT INTO public.beds (room_id, bed_label, is_occupied) VALUES
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0101', 'B1', true),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0101', 'B2', true),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0101', 'B3', true),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0101', 'B4', true),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0101', 'B5', false),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0101', 'B6', false),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0102', 'B1', true),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0102', 'B2', true),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0102', 'B3', false),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb0102', 'B4', false),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbb1101', 'B1', false)
ON CONFLICT (room_id, bed_label) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 5. Property amenities (triggers sync properties.amenity_codes)
-- ---------------------------------------------------------------------------
INSERT INTO public.property_amenities (property_id, amenity_code) VALUES
  -- Launch property (Balewadi)
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'wifi'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'food'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'laundry'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'ac'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'power_backup'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'ro_water'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'cctv'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'housekeeping'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', 'parking'),

  -- Hinjewadi
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', 'wifi'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', 'food'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', 'power_backup'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', 'parking'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', 'ro_water'),

  -- Kothrud
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'wifi'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'food'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'cctv'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'ro_water'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'housekeeping'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', 'washing_machine'),

  -- Shivajinagar
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa04', 'wifi'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa04', 'ro_water'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa04', 'cctv'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa04', 'washing_machine'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa04', 'study_table'),

  -- Viman Nagar
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa05', 'wifi'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa05', 'ac'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa05', 'housekeeping'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa05', 'study_table'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa05', 'fridge'),

  -- Kharadi
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa06', 'wifi'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa06', 'food'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa06', 'laundry'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa06', 'power_backup'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa06', 'parking'),

  -- Powai
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa07', 'wifi'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa07', 'ac'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa07', 'cctv'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa07', 'housekeeping'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa07', 'fridge'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa07', 'washing_machine'),

  -- Andheri West
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa08', 'wifi'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa08', 'ac'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa08', 'power_backup'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa08', 'cctv'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa08', 'housekeeping'),

  -- Bandra West
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa09', 'wifi'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa09', 'ac'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa09', 'laundry'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa09', 'housekeeping'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa09', 'cctv'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa09', 'power_backup'),

  -- Thane West
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa10', 'wifi'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa10', 'ro_water'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa10', 'washing_machine'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa10', 'cctv'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa10', 'study_table'),

  -- Draft PG
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa11', 'wifi')
ON CONFLICT (property_id, amenity_code) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 6. Property images (triggers sync properties.cover_image_path)
-- ---------------------------------------------------------------------------
INSERT INTO public.property_images (id, property_id, storage_path, sort_order, is_cover) VALUES
  ('cccccccc-cccc-4ccc-8ccc-cccccccc0101', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', '/images/pgs/balewadi-cover.svg', 0, true),
  ('cccccccc-cccc-4ccc-8ccc-cccccccc0102', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', '/images/pgs/balewadi-room.svg', 1, false),
  ('cccccccc-cccc-4ccc-8ccc-cccccccc0201', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', '/images/pgs/hinjewadi-cover.svg', 0, true),
  ('cccccccc-cccc-4ccc-8ccc-cccccccc0301', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', '/images/pgs/kothrud-cover.svg', 0, true),
  ('cccccccc-cccc-4ccc-8ccc-cccccccc0401', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa04', '/images/pgs/shivajinagar-cover.svg', 0, true),
  ('cccccccc-cccc-4ccc-8ccc-cccccccc0501', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa05', '/images/pgs/viman-nagar-cover.svg', 0, true),
  ('cccccccc-cccc-4ccc-8ccc-cccccccc0601', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa06', '/images/pgs/kharadi-cover.svg', 0, true),
  ('cccccccc-cccc-4ccc-8ccc-cccccccc0701', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa07', '/images/pgs/powai-cover.svg', 0, true),
  ('cccccccc-cccc-4ccc-8ccc-cccccccc0801', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa08', '/images/pgs/andheri-cover.svg', 0, true),
  ('cccccccc-cccc-4ccc-8ccc-cccccccc0901', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa09', '/images/pgs/bandra-cover.svg', 0, true),
  ('cccccccc-cccc-4ccc-8ccc-cccccccc1001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa10', '/images/pgs/thane-cover.svg', 0, true),
  ('cccccccc-cccc-4ccc-8ccc-cccccccc1101', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa11', '/images/pgs/balewadi-room.svg', 0, true)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 7. Reviews (triggers sync rating_avg and rating_count; Viman Nagar & Thane
--    deliberately left unrated so rating_avg IS NULL -> "Not rated yet")
-- ---------------------------------------------------------------------------
INSERT INTO public.reviews (id, property_id, seeker_id, author_display_name, rating, comment, is_hidden) VALUES
  (
    'dddddddd-dddd-4ddd-8ddd-dddddddd0101',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
    '22222222-2222-4222-8222-222222222201',
    'Rohan S.', 5,
    'Clean rooms right off Balewadi High Street. Homemade poha and chapatis are consistent and Wi-Fi never dropped during WFH.',
    false
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-dddddddd0102',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
    '22222222-2222-4222-8222-222222222203',
    'Prathamesh N.', 4,
    'Good double sharing room and attentive caretaker. Parking gets busy after 9 PM but manageable.',
    false
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-dddddddd0201',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02',
    '22222222-2222-4222-8222-222222222201',
    'Rohan S.', 4,
    'Very convenient for Hinjewadi Phase 1 walk. Power backup handles summer outages seamlessly.',
    false
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-dddddddd0301',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03',
    '22222222-2222-4222-8222-222222222202',
    'Aditi J.', 5,
    'Safe locality, strict entry log, and tasty Maharashtrian dinner. Two minutes from Vanaz Metro.',
    false
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-dddddddd0401',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa04',
    '22222222-2222-4222-8222-222222222202',
    'Aditi J.', 4,
    'Quiet study environment and reliable laundry area.',
    false
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-dddddddd0601',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa06',
    '22222222-2222-4222-8222-222222222203',
    'Prathamesh N.', 4,
    'Five minute walk to EON IT Park, fair deposit.',
    false
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-dddddddd0701',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa07',
    '22222222-2222-4222-8222-222222222202',
    'Aditi J.', 5,
    'Spotless rooms and responsive owner. Worth the Powai rent.',
    false
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-dddddddd0801',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa08',
    '22222222-2222-4222-8222-222222222201',
    'Rohan S.', 4,
    'Super close to DN Nagar metro, neat common kitchen.',
    false
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-dddddddd0901',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa09',
    '22222222-2222-4222-8222-222222222203',
    'Prathamesh N.', 5,
    'Quiet Bandra lane and quick BKC bus/auto access.',
    false
  ),
  -- Hidden review that must never count towards rating or appear publicly.
  (
    'dddddddd-dddd-4ddd-8ddd-dddddddd0902',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa09',
    '22222222-2222-4222-8222-222222222201',
    'Rohan S.', 1,
    'Moderated spam review — must be excluded by RLS and rating trigger.',
    true
  )
ON CONFLICT (id) DO NOTHING;
