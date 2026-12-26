CREATE OR REPLACE FUNCTION public.guard_device_owner_heartbeat_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_is_trusted boolean;
BEGIN
  v_is_trusted :=
    current_user IN ('postgres', 'service_role')
    OR (
      v_user_id IS NOT NULL
      AND (
        public.has_role(v_user_id, 'admin') IS TRUE
        OR public.has_role(v_user_id, 'owner') IS TRUE
      )
    );

  IF v_is_trusted THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    RAISE EXCEPTION 'device registration requires an admin, owner, or service role'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF v_user_id IS NULL OR OLD.owner_user_id IS DISTINCT FROM v_user_id THEN
    RAISE EXCEPTION 'device owner may only update their own heartbeat'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF (to_jsonb(NEW) - ARRAY['last_seen_at', 'last_seen_ip', 'updated_at'])
     IS DISTINCT FROM
     (to_jsonb(OLD) - ARRAY['last_seen_at', 'last_seen_ip', 'updated_at']) THEN
    RAISE EXCEPTION 'device owners may only update heartbeat fields'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  NEW.last_seen_at := statement_timestamp();
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.guard_device_owner_heartbeat_update() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.guard_device_owner_heartbeat_update() TO service_role;

DO $$
BEGIN
  IF to_regclass('public.devices') IS NULL THEN
    RAISE EXCEPTION
      'device owner trust guard not installed: public.devices is missing; apply the canonical device registry migration first';
  END IF;

  DROP TRIGGER IF EXISTS trg_devices_guard_owner_heartbeat ON public.devices;
  CREATE TRIGGER trg_devices_guard_owner_heartbeat
    BEFORE INSERT OR UPDATE ON public.devices
    FOR EACH ROW
    EXECUTE FUNCTION public.guard_device_owner_heartbeat_update();
END $$;
