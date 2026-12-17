-- Dedicated SSSK-PG extensions: branch/wing metadata, room numbers,
-- individual bed-slot count sync, PG services catalog, and nearby landmarks.

ALTER TABLE public.properties
  ADD COLUMN IF NOT EXISTS branch_label text NOT NULL DEFAULT 'Main Wing',
  ADD COLUMN IF NOT EXISTS is_flagship boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS nearby_landmarks jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.rooms
  ADD COLUMN IF NOT EXISTS room_number text NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS public.property_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  code text NOT NULL CHECK (code ~ '^[a-z0-9_]+$'),
  category text NOT NULL CHECK (category IN ('meals', 'connectivity', 'housekeeping', 'safety', 'utilities')),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  timing text,
  included_in_rent boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  UNIQUE (property_id, code)
);

ALTER TABLE public.property_services ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_property_services_order
  ON public.property_services (property_id, sort_order ASC);

CREATE INDEX IF NOT EXISTS idx_beds_room_label
  ON public.beds (room_id, bed_label ASC);

DROP POLICY IF EXISTS "property_services_public_read" ON public.property_services;
CREATE POLICY "property_services_public_read"
  ON public.property_services
  FOR SELECT
  USING (
    public.is_property_active(property_id)
    OR public.is_property_owner(property_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "property_services_owner_manage" ON public.property_services;
CREATE POLICY "property_services_owner_manage"
  ON public.property_services
  FOR ALL
  USING (public.is_property_owner(property_id) OR public.is_admin())
  WITH CHECK (public.is_property_owner(property_id) OR public.is_admin());

-- Keep room available_beds / total_beds aligned whenever individual bed slots change.
CREATE OR REPLACE FUNCTION public.sync_room_bed_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_room_id uuid;
  v_total integer;
  v_avail integer;
BEGIN
  v_room_id := coalesce(NEW.room_id, OLD.room_id);

  SELECT
    count(*)::integer,
    count(*) FILTER (WHERE NOT b.is_occupied)::integer
  INTO v_total, v_avail
  FROM public.beds b
  WHERE b.room_id = v_room_id;

  IF v_total > 0 THEN
    UPDATE public.rooms r
    SET
      total_beds = v_total,
      available_beds = v_avail
    WHERE r.id = v_room_id;
  END IF;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_beds_sync_room_counts ON public.beds;
CREATE TRIGGER trg_beds_sync_room_counts
  AFTER INSERT OR UPDATE OR DELETE ON public.beds
  FOR EACH ROW EXECUTE FUNCTION public.sync_room_bed_counts();
