-- MIG-0087: scope approval requests to their owning business (organisation).
--
-- Builds on MIG-0086 (independent, pending-only decisions) and the existing
-- tenancy architecture: organisations, organisation_memberships (per-business
-- role) and organisation_active_context (explicit active business).
--
--   * Every new request carries an explicit organisation_id, taken from the
--     requester's active business. Legacy rows are NOT backfilled: without a
--     verifiable business they stay undecidable (fail closed).
--   * Requesting: active member of that business whose membership role holds
--     the permission in role_permissions (owner/admin/office/estimator/tradie).
--   * Deciding: an owner/admin membership in that business, acting with it as
--     their active business, or an explicit, unexpired, unrevoked delegation
--     granted by that business. Global user_roles never grant approval reach.
--   * Requester and approver stay distinct; decisions stay pending-only.

-- 1. Explicit business identity ------------------------------------------------
ALTER TABLE public.approval_requests
  ADD COLUMN IF NOT EXISTS organisation_id uuid REFERENCES public.organisations(id);

-- NOT VALID: legacy rows keep NULL (never assumed), but every INSERT and every
-- UPDATE of any row must satisfy it, so a legacy row cannot be decided.
ALTER TABLE public.approval_requests
  ADD CONSTRAINT approval_requests_organisation_required
  CHECK (organisation_id IS NOT NULL) NOT VALID;

CREATE INDEX IF NOT EXISTS approval_requests_org_status_idx
  ON public.approval_requests (organisation_id, status);

-- 2. Explicit cross-business delegation ---------------------------------------
-- Narrow on purpose: a delegation confers approval decisions for one business
-- and nothing else. It is not a membership and not a user_roles row, because
-- has_role()/is_staff() ignore user_roles scope and would leak global reach.
CREATE TABLE IF NOT EXISTS public.approval_delegations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  delegate_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  delegate_home_organisation_id uuid NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  granted_by uuid NOT NULL REFERENCES auth.users(id),
  reason text NOT NULL,
  expires_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid REFERENCES auth.users(id),
  -- Why a row stopped being the pair's open row: 'revoked' by an approver, or
  -- 'expired_renewed' when a grant replaced a lapsed, never-revoked row.
  closed_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT approval_delegations_cross_business CHECK (delegate_home_organisation_id <> organisation_id),
  CONSTRAINT approval_delegations_not_self CHECK (granted_by <> delegate_user_id),
  CONSTRAINT approval_delegations_reason CHECK (length(btrim(reason)) > 0),
  CONSTRAINT approval_delegations_closed_reason CHECK (
    (revoked_at IS NULL AND revoked_by IS NULL AND closed_reason IS NULL)
    OR (revoked_at IS NOT NULL AND revoked_by IS NOT NULL AND closed_reason IN ('revoked', 'expired_renewed')))
);
-- At most one open (unrevoked) row per business and delegate. An open row may
-- have lapsed (expires_at <= now()); it then confers nothing, and the next
-- grant closes it as 'expired_renewed' before inserting the replacement.
CREATE UNIQUE INDEX IF NOT EXISTS approval_delegations_one_live
  ON public.approval_delegations (organisation_id, delegate_user_id) WHERE revoked_at IS NULL;

ALTER TABLE public.approval_delegations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.approval_delegations FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.approval_delegations TO authenticated;
GRANT ALL ON public.approval_delegations TO service_role;

-- 3. Authority helpers (read only auth.uid(); never another user's standing) -
CREATE OR REPLACE FUNCTION public.is_org_approver(_org_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND _org_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.organisation_memberships m
     WHERE m.user_id = auth.uid() AND m.organisation_id = _org_id
       AND m.state = 'active' AND m.role IN ('owner', 'admin'))
$$;

CREATE OR REPLACE FUNCTION public.can_decide_approval_in(_org_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND _org_id IS NOT NULL AND (
    -- Own business, under it as the explicit active context.
    (public.active_organisation_id(auth.uid()) = _org_id AND public.is_org_approver(_org_id))
    OR
    -- Explicit delegation, exercised from the delegate's home business while
    -- they still hold owner/admin there.
    EXISTS (
      SELECT 1 FROM public.approval_delegations d
       WHERE d.organisation_id = _org_id
         AND d.delegate_user_id = auth.uid()
         AND d.revoked_at IS NULL
         AND (d.expires_at IS NULL OR d.expires_at > now())
         AND public.active_organisation_id(auth.uid()) = d.delegate_home_organisation_id
         AND public.is_org_approver(d.delegate_home_organisation_id))
  )
$$;

CREATE OR REPLACE FUNCTION public.can_request_approval_in(_org_id uuid, _permission_key text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND _org_id IS NOT NULL
     AND public.active_organisation_id(auth.uid()) = _org_id
     AND EXISTS (
       SELECT 1
         FROM public.organisation_memberships m
         JOIN public.role_permissions rp ON rp.role = m.role
         JOIN public.permissions p ON p.id = rp.permission_id
        WHERE m.user_id = auth.uid() AND m.organisation_id = _org_id AND m.state = 'active'
          AND m.role IN ('owner', 'admin', 'office', 'estimator', 'tradie')
          AND p.key = _permission_key AND p.is_active)
$$;

REVOKE ALL ON FUNCTION public.is_org_approver(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.can_decide_approval_in(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.can_request_approval_in(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_org_approver(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_decide_approval_in(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_request_approval_in(uuid, text) TO authenticated, service_role;

-- 4. Write-time coherence: a request's entity must belong to its business ----
CREATE OR REPLACE FUNCTION public.guard_approval_request_org()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _scope record;
BEGIN
  IF NEW.entity_type IS NULL AND NEW.entity_id IS NULL THEN
    RETURN NEW;
  END IF;
  IF NEW.entity_type IS NULL OR NEW.entity_id IS NULL THEN
    RAISE EXCEPTION 'approval request refused: entity_type and entity_id must be given together'
      USING ERRCODE = 'check_violation';
  END IF;
  SELECT * INTO _scope FROM public.entity_scope(NEW.entity_type, NEW.entity_id);
  IF _scope.status IS DISTINCT FROM 'scoped' THEN
    RAISE EXCEPTION 'approval request refused: % % has scope % (cannot verify its business)',
      NEW.entity_type, NEW.entity_id, _scope.status USING ERRCODE = 'check_violation';
  END IF;
  PERFORM public.assert_same_organisation(NEW.organisation_id, _scope.organisation_id);
  IF NEW.organisation_id IS NULL THEN
    RAISE EXCEPTION 'approval request refused: no business identity' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_approval_request_org() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_approval_request_org ON public.approval_requests;
CREATE TRIGGER guard_approval_request_org BEFORE INSERT OR UPDATE ON public.approval_requests
  FOR EACH ROW EXECUTE FUNCTION public.guard_approval_request_org();

-- 5. Policies -------------------------------------------------------------------
-- organisation_id is set once at INSERT; MIG-0086's column grants already keep
-- authenticated UPDATE to (status, decision_reason, approver_id, decided_at).

DROP POLICY IF EXISTS "approvals visible requester or admin" ON public.approval_requests;
CREATE POLICY "approvals visible requester or business approver"
  ON public.approval_requests FOR SELECT TO authenticated
  USING (requested_by = auth.uid() OR public.can_decide_approval_in(organisation_id));

DROP POLICY IF EXISTS "approvals insert pending by staff" ON public.approval_requests;
CREATE POLICY "approvals insert pending in active business"
  ON public.approval_requests FOR INSERT TO authenticated
  WITH CHECK (
    requested_by = auth.uid()
    AND organisation_id IS NOT NULL
    AND public.can_request_approval_in(organisation_id, permission_key)
    AND status = 'pending'
    AND approver_id IS NULL
    AND decided_at IS NULL
    AND decision_reason IS NULL
  );

DROP POLICY IF EXISTS "approvals decide pending independent owner_admin" ON public.approval_requests;
CREATE POLICY "approvals decide pending independent business approver"
  ON public.approval_requests FOR UPDATE TO authenticated
  USING (
    status = 'pending'
    AND organisation_id IS NOT NULL
    AND requested_by <> auth.uid()
    AND public.can_decide_approval_in(organisation_id)
  )
  WITH CHECK (
    status IN ('approved', 'rejected')
    AND organisation_id IS NOT NULL
    AND requested_by <> auth.uid()
    AND approver_id = auth.uid()
    AND decided_at IS NOT NULL
    AND public.can_decide_approval_in(organisation_id)
  );

CREATE POLICY "delegations visible to business approvers and delegate"
  ON public.approval_delegations FOR SELECT TO authenticated
  USING (delegate_user_id = auth.uid() OR public.can_decide_approval_in(organisation_id));

-- 6. Delegation grant / revoke (the only write path for authenticated) -------
CREATE OR REPLACE FUNCTION public.grant_approval_delegation(
  _delegate_user_id uuid, _delegate_home_organisation_id uuid, _reason text, _expires_at timestamptz DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _org uuid; _id uuid; _prior_id uuid; _prior_expires timestamptz;
BEGIN
  _org := public.active_organisation_id(_uid);
  IF _uid IS NULL OR _org IS NULL OR NOT public.is_org_approver(_org) THEN
    RAISE EXCEPTION 'delegation refused: grantor must be an owner/admin acting in their active business'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF _delegate_user_id = _uid THEN
    RAISE EXCEPTION 'delegation refused: cannot delegate to yourself' USING ERRCODE = 'check_violation';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.organisation_memberships m
                  WHERE m.user_id = _delegate_user_id AND m.organisation_id = _delegate_home_organisation_id
                    AND m.state = 'active' AND m.role IN ('owner', 'admin')) THEN
    RAISE EXCEPTION 'delegation refused: delegate must be an active owner/admin of their home business'
      USING ERRCODE = 'check_violation';
  END IF;
  IF _expires_at IS NOT NULL AND _expires_at <= now() THEN
    RAISE EXCEPTION 'delegation refused: expiry is in the past' USING ERRCODE = 'check_violation';
  END IF;
  -- Renewal. Lock the pair's open row, if any. A live one must be revoked
  -- first, so every change of terms has its own grant and revoke record. A
  -- lapsed one is closed here, in the same transaction as its replacement.
  -- Concurrent grants for the same pair serialise on this lock or, when no row
  -- exists yet, on approval_delegations_one_live: exactly one succeeds.
  SELECT d.id, d.expires_at INTO _prior_id, _prior_expires
    FROM public.approval_delegations d
   WHERE d.organisation_id = _org AND d.delegate_user_id = _delegate_user_id AND d.revoked_at IS NULL
   FOR UPDATE;
  IF _prior_id IS NOT NULL AND (_prior_expires IS NULL OR _prior_expires > now()) THEN
    RAISE EXCEPTION 'delegation refused: a live delegation already exists for this delegate; revoke it first'
      USING ERRCODE = 'unique_violation';
  END IF;
  IF _prior_id IS NOT NULL THEN
    UPDATE public.approval_delegations
       SET revoked_at = now(), revoked_by = _uid, closed_reason = 'expired_renewed'
     WHERE id = _prior_id AND revoked_at IS NULL;
  END IF;
  INSERT INTO public.approval_delegations
    (organisation_id, delegate_user_id, delegate_home_organisation_id, granted_by, reason, expires_at)
  VALUES (_org, _delegate_user_id, _delegate_home_organisation_id, _uid, _reason, _expires_at)
  RETURNING id INTO _id;
  IF _prior_id IS NOT NULL THEN
    INSERT INTO public.system_events (name, pillar, actor_user_id, cell_kind, cell_id, payload, occurred_at)
    VALUES ('approval.delegation.expired_closed', 'steward', _uid, 'organisation', _org,
            jsonb_build_object('delegation_id', _prior_id, 'organisation_id', _org, 'delegate_user_id', _delegate_user_id,
                               'expired_at', _prior_expires, 'replaced_by', _id), now());
  END IF;
  INSERT INTO public.system_events (name, pillar, actor_user_id, cell_kind, cell_id, payload, occurred_at)
  VALUES ('approval.delegation.granted', 'steward', _uid, 'organisation', _org,
          jsonb_build_object('delegation_id', _id, 'organisation_id', _org, 'delegate_user_id', _delegate_user_id,
                             'delegate_home_organisation_id', _delegate_home_organisation_id,
                             'expires_at', _expires_at, 'reason', _reason, 'renews', _prior_id), now());
  RETURN _id;
END;
$$;

-- Idempotent: returns true when this call revoked the delegation, false when
-- it was already closed. Only the call that performs the transition writes an
-- audit event, so concurrent or repeated revokes yield exactly one event.
-- Authority is checked on every call, including for already-closed rows.
CREATE OR REPLACE FUNCTION public.revoke_approval_delegation(_delegation_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _org uuid; _closed uuid;
BEGIN
  SELECT organisation_id INTO _org FROM public.approval_delegations WHERE id = _delegation_id;
  IF _org IS NULL OR public.active_organisation_id(_uid) IS DISTINCT FROM _org OR NOT public.is_org_approver(_org) THEN
    RAISE EXCEPTION 'revocation refused' USING ERRCODE = 'insufficient_privilege';
  END IF;
  -- The guarded UPDATE is the transition. A concurrent revoker blocks on the
  -- row lock, re-checks revoked_at IS NULL against the committed row and
  -- updates nothing.
  UPDATE public.approval_delegations
     SET revoked_at = now(), revoked_by = _uid, closed_reason = 'revoked'
   WHERE id = _delegation_id AND revoked_at IS NULL
  RETURNING id INTO _closed;
  IF _closed IS NULL THEN
    RETURN false;
  END IF;
  INSERT INTO public.system_events (name, pillar, actor_user_id, cell_kind, cell_id, payload, occurred_at)
  VALUES ('approval.delegation.revoked', 'steward', _uid, 'organisation', _org,
          jsonb_build_object('delegation_id', _delegation_id, 'organisation_id', _org), now());
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.grant_approval_delegation(uuid, uuid, text, timestamptz) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.revoke_approval_delegation(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.grant_approval_delegation(uuid, uuid, text, timestamptz) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.revoke_approval_delegation(uuid) TO authenticated, service_role;
