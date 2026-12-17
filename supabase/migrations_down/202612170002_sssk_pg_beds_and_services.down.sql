DROP TRIGGER IF EXISTS trg_beds_sync_room_counts ON public.beds;
DROP FUNCTION IF EXISTS public.sync_room_bed_counts();

DROP POLICY IF EXISTS "property_services_owner_manage" ON public.property_services;
DROP POLICY IF EXISTS "property_services_public_read" ON public.property_services;
DROP INDEX IF EXISTS idx_beds_room_label;
DROP INDEX IF EXISTS idx_property_services_order;
DROP TABLE IF EXISTS public.property_services;

ALTER TABLE public.rooms DROP COLUMN IF EXISTS room_number;
ALTER TABLE public.properties
  DROP COLUMN IF EXISTS nearby_landmarks,
  DROP COLUMN IF EXISTS is_flagship,
  DROP COLUMN IF EXISTS branch_label;
