-- Resolve properties only inside the caller's validated active organisation.
CREATE OR REPLACE FUNCTION public.resolve_or_create_property_for_active_org(
  _address_line1 text,
  _suburb text DEFAULT NULL,
  _state text DEFAULT NULL,
  _postcode text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _user_id uuid := auth.uid();
  _organisation_id uuid;
  _address_hash text;
  _property_id uuid;
BEGIN
  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'property resolution requires an authenticated user'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('admin', 'tradie', 'owner', 'office', 'estimator')
  ) THEN
    RAISE EXCEPTION 'property resolution requires a staff role'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  _organisation_id := public.active_organisation_id(_user_id);
  IF _organisation_id IS NULL THEN
    RAISE EXCEPTION 'property resolution requires an active organisation'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF _address_line1 IS NULL OR length(trim(_address_line1)) = 0 THEN
    RAISE EXCEPTION 'address is required';
  END IF;

  _address_hash := public.normalize_address(
    _address_line1 || coalesce(_suburb, '') || coalesce(_postcode, '')
  );
  SELECT id
    INTO _property_id
    FROM public.properties
   WHERE organisation_id = _organisation_id
     AND address_hash = _address_hash
   LIMIT 1;

  IF _property_id IS NULL THEN
    INSERT INTO public.properties (
      organisation_id, address_line1, suburb, state, postcode
    )
    VALUES (
      _organisation_id, _address_line1, _suburb, _state, _postcode
    )
    ON CONFLICT (organisation_id, address_hash) DO UPDATE
      SET address_line1 = public.properties.address_line1
    RETURNING id INTO _property_id;
  END IF;

  RETURN _property_id;
END;
$$;

REVOKE ALL ON FUNCTION public.resolve_or_create_property_for_active_org(text, text, text, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.resolve_or_create_property_for_active_org(text, text, text, text)
  TO authenticated;
COMMENT ON FUNCTION public.resolve_or_create_property_for_active_org(text, text, text, text) IS
  'INTENT: Staff resolves or creates a property in the validated active organisation; callers: authenticated.';

-- Keep device owners on the established heartbeat-only path. Trusted device
-- identity, ownership, trust and capability fields remain steward-controlled.

CREATE OR REPLACE FUNCTION public.guard_device_owner_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  _user_id uuid := auth.uid();
BEGIN
  IF _user_id IS NULL
     OR public.has_role(_user_id, 'admin') IS TRUE
     OR public.has_role(_user_id, 'owner') IS TRUE THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    RAISE EXCEPTION 'device registration requires an admin or owner role'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF OLD.owner_user_id IS DISTINCT FROM _user_id THEN
    RAISE EXCEPTION 'device owner may only update their own device heartbeat'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF NEW.device_id IS DISTINCT FROM OLD.device_id
     OR NEW.id IS DISTINCT FROM OLD.id
     OR NEW.name IS DISTINCT FROM OLD.name
     OR NEW.kind IS DISTINCT FROM OLD.kind
     OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.owner_user_id IS DISTINCT FROM OLD.owner_user_id
     OR NEW.linked_entity_kind IS DISTINCT FROM OLD.linked_entity_kind
     OR NEW.linked_entity_id IS DISTINCT FROM OLD.linked_entity_id
     OR NEW.public_key IS DISTINCT FROM OLD.public_key
     OR NEW.capabilities IS DISTINCT FROM OLD.capabilities
     OR NEW.metadata IS DISTINCT FROM OLD.metadata
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'trusted device fields and capabilities require an admin or owner role'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  NEW.last_seen_at := statement_timestamp();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_device_owner_mutation() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.guard_device_owner_mutation() TO authenticated, service_role;

DROP TRIGGER IF EXISTS guard_device_owner_mutation ON public.devices;
CREATE TRIGGER guard_device_owner_mutation
  BEFORE INSERT OR UPDATE ON public.devices
  FOR EACH ROW EXECUTE FUNCTION public.guard_device_owner_mutation();
