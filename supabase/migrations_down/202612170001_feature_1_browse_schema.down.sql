-- Paired down migration for 202612170001_feature_1_browse_schema.sql

DROP POLICY IF EXISTS property_images_bucket_read_active ON storage.objects;
DROP FUNCTION IF EXISTS public.can_read_property_image(text);
DELETE FROM storage.buckets WHERE id = 'property-images';

DROP FUNCTION IF EXISTS public.search_properties(
  text, text, text, integer, integer, public.gender_policy, public.room_type[],
  text[], double precision, double precision, double precision, text, text, integer
);
DROP FUNCTION IF EXISTS public.decode_search_cursor(text);
DROP FUNCTION IF EXISTS public.encode_search_cursor(jsonb);

DROP TRIGGER IF EXISTS trg_reviews_sync_rating ON public.reviews;
DROP TRIGGER IF EXISTS trg_property_images_sync_cover ON public.property_images;
DROP TRIGGER IF EXISTS trg_property_amenities_sync_codes ON public.property_amenities;
DROP TRIGGER IF EXISTS trg_rooms_sync_starting_rent ON public.rooms;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS trg_reviews_updated_at ON public.reviews;
DROP TRIGGER IF EXISTS trg_rooms_updated_at ON public.rooms;
DROP TRIGGER IF EXISTS trg_properties_updated_at ON public.properties;
DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;

DROP FUNCTION IF EXISTS public.sync_property_rating();
DROP FUNCTION IF EXISTS public.sync_cover_image();
DROP FUNCTION IF EXISTS public.sync_amenity_codes();
DROP FUNCTION IF EXISTS public.sync_starting_rent();
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP FUNCTION IF EXISTS public.set_updated_at();

DROP FUNCTION IF EXISTS public.get_property_owner_card(uuid);
DROP FUNCTION IF EXISTS public.is_room_property_accessible(uuid);
DROP FUNCTION IF EXISTS public.is_property_owner(uuid);
DROP FUNCTION IF EXISTS public.is_property_active(uuid);
DROP FUNCTION IF EXISTS public.is_admin();
DROP FUNCTION IF EXISTS public.current_user_role();

DROP TABLE IF EXISTS public.reviews;
DROP TABLE IF EXISTS public.property_images;
DROP TABLE IF EXISTS public.property_amenities;
DROP TABLE IF EXISTS public.amenities;
DROP TABLE IF EXISTS public.beds;
DROP TABLE IF EXISTS public.rooms;
DROP TABLE IF EXISTS public.properties;
DROP TABLE IF EXISTS public.profiles;

DROP TYPE IF EXISTS public.room_type;
DROP TYPE IF EXISTS public.property_status;
DROP TYPE IF EXISTS public.gender_policy;
DROP TYPE IF EXISTS public.user_role;
