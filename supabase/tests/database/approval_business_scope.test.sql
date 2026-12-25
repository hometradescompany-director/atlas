BEGIN;
SELECT plan(47);
INSERT INTO auth.users (id, email) VALUES
  ('00000001-0000-4000-8000-000000000001', 'scope-0@example.test'),
  ('00000002-0000-4000-8000-000000000002', 'scope-1@example.test'),
  ('00000003-0000-4000-8000-000000000003', 'scope-2@example.test'),
  ('00000004-0000-4000-8000-000000000004', 'scope-3@example.test'),
  ('00000005-0000-4000-8000-000000000005', 'scope-4@example.test'),
  ('00000006-0000-4000-8000-000000000006', 'scope-5@example.test'),
  ('00000007-0000-4000-8000-000000000007', 'scope-6@example.test'),
  ('00000008-0000-4000-8000-000000000008', 'scope-7@example.test'),
  ('00000009-0000-4000-8000-000000000009', 'scope-8@example.test'),
  ('00000010-0000-4000-8000-000000000010', 'scope-9@example.test'),
  ('00000011-0000-4000-8000-000000000011', 'scope-10@example.test');
INSERT INTO public.user_roles (user_id, role) VALUES ('00000011-0000-4000-8000-000000000011', 'owner'), ('00000011-0000-4000-8000-000000000011', 'admin');
INSERT INTO public.organisations (id, slug, name) VALUES ('a0000000-0000-4000-8000-00000000000a', 'scope-a', 'Business A'), ('b0000000-0000-4000-8000-00000000000b', 'scope-b', 'Business B');
INSERT INTO public.organisation_memberships (organisation_id, user_id, role) VALUES
  ('a0000000-0000-4000-8000-00000000000a', '00000001-0000-4000-8000-000000000001', 'owner'),
  ('a0000000-0000-4000-8000-00000000000a', '00000002-0000-4000-8000-000000000002', 'admin'),
  ('a0000000-0000-4000-8000-00000000000a', '00000003-0000-4000-8000-000000000003', 'tradie'),
  ('a0000000-0000-4000-8000-00000000000a', '00000004-0000-4000-8000-000000000004', 'office'),
  ('a0000000-0000-4000-8000-00000000000a', '00000005-0000-4000-8000-000000000005', 'estimator'),
  ('a0000000-0000-4000-8000-00000000000a', '00000006-0000-4000-8000-000000000006', 'customer'),
  ('a0000000-0000-4000-8000-00000000000a', '00000010-0000-4000-8000-000000000010', 'admin'),
  ('a0000000-0000-4000-8000-00000000000a', '00000009-0000-4000-8000-000000000009', 'owner'),
  ('b0000000-0000-4000-8000-00000000000b', '00000009-0000-4000-8000-000000000009', 'owner'),
  ('b0000000-0000-4000-8000-00000000000b', '00000007-0000-4000-8000-000000000007', 'owner'),
  ('b0000000-0000-4000-8000-00000000000b', '00000008-0000-4000-8000-000000000008', 'tradie');
INSERT INTO public.organisation_active_context (user_id, organisation_id) VALUES
  ('00000001-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-00000000000a'),
  ('00000002-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-00000000000a'),
  ('00000003-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-00000000000a'),
  ('00000004-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-00000000000a'),
  ('00000005-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-00000000000a'),
  ('00000006-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-00000000000a'),
  ('00000010-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-00000000000a'),
  ('00000009-0000-4000-8000-000000000009', 'a0000000-0000-4000-8000-00000000000a'),
  ('00000007-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-00000000000b'),
  ('00000008-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-00000000000b');
INSERT INTO public.permissions (key, module, action, requires_approval) VALUES
  ('scope.request', 'approval_scope', 'test', true), ('scope.ungranted', 'approval_scope', 'test', true);
INSERT INTO public.role_permissions (role, permission_id, requires_approval)
SELECT r::app_role, p.id, true FROM public.permissions p,
  unnest(ARRAY['owner','admin','office','estimator','tradie','customer']) r
 WHERE p.key = 'scope.request';
INSERT INTO public.customers (id, name, organisation_id) VALUES ('c0000000-0000-4000-8000-00000000000b', 'B customer', 'b0000000-0000-4000-8000-00000000000b');
INSERT INTO public.approval_requests (id, requested_by, permission_key, organisation_id) VALUES
  ('00000001-1111-4111-8111-111111111111', '00000003-0000-4000-8000-000000000003', 'scope.request', 'a0000000-0000-4000-8000-00000000000a'),
  ('00000002-1111-4111-8111-111111111111', '00000003-0000-4000-8000-000000000003', 'scope.request', 'a0000000-0000-4000-8000-00000000000a'),
  ('00000003-1111-4111-8111-111111111111', '00000008-0000-4000-8000-000000000008', 'scope.request', 'b0000000-0000-4000-8000-00000000000b'),
  ('00000004-1111-4111-8111-111111111111', '00000008-0000-4000-8000-000000000008', 'scope.request', 'b0000000-0000-4000-8000-00000000000b'),
  ('00000005-1111-4111-8111-111111111111', '00000008-0000-4000-8000-000000000008', 'scope.request', 'b0000000-0000-4000-8000-00000000000b'),
  ('00000006-1111-4111-8111-111111111111', '00000008-0000-4000-8000-000000000008', 'scope.request', 'b0000000-0000-4000-8000-00000000000b'),
  ('00000007-1111-4111-8111-111111111111', '00000008-0000-4000-8000-000000000008', 'scope.request', 'b0000000-0000-4000-8000-00000000000b'),
  ('00000008-1111-4111-8111-111111111111', '00000008-0000-4000-8000-000000000008', 'scope.request', 'b0000000-0000-4000-8000-00000000000b');
-- Legacy row: reproduce a row filed before MIG-0087 (no verifiable business)
-- by recreating the NOT VALID constraint around it, as the migration left it.
ALTER TABLE public.approval_requests DROP CONSTRAINT approval_requests_organisation_required;
INSERT INTO public.approval_requests (id, requested_by, permission_key) VALUES ('00000009-1111-4111-8111-111111111111', '00000003-0000-4000-8000-000000000003', 'scope.request');
ALTER TABLE public.approval_requests ADD CONSTRAINT approval_requests_organisation_required CHECK (organisation_id IS NOT NULL) NOT VALID;
SELECT ok(NOT has_column_privilege('authenticated', 'public.approval_requests', 'organisation_id', 'UPDATE'),
  'business identity cannot be rewritten after filing');
-- Role permissions for filing
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000004-0000-4000-8000-000000000004', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000004-0000-4000-8000-000000000004","role":"authenticated"}', true);
SELECT lives_ok($$INSERT INTO public.approval_requests (id, requested_by, permission_key, organisation_id) VALUES ('00000021-1111-4111-8111-111111111111', auth.uid(), 'scope.request', 'a0000000-0000-4000-8000-00000000000a')$$, 'office staff can file a request for a permission their role holds');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000005-0000-4000-8000-000000000005', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000005-0000-4000-8000-000000000005","role":"authenticated"}', true);
SELECT lives_ok($$INSERT INTO public.approval_requests (id, requested_by, permission_key, organisation_id) VALUES ('00000022-1111-4111-8111-111111111111', auth.uid(), 'scope.request', 'a0000000-0000-4000-8000-00000000000a')$$, 'estimators can file a request for a permission their role holds');
SELECT throws_ok($$INSERT INTO public.approval_requests (id, requested_by, permission_key, organisation_id) VALUES ('00000023-1111-4111-8111-111111111111', auth.uid(), 'scope.ungranted', 'a0000000-0000-4000-8000-00000000000a')$$, '42501', NULL, 'estimators cannot file for a permission their role does not hold');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000006-0000-4000-8000-000000000006', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000006-0000-4000-8000-000000000006","role":"authenticated"}', true);
SELECT throws_ok($$INSERT INTO public.approval_requests (id, requested_by, permission_key, organisation_id) VALUES ('00000024-1111-4111-8111-111111111111', auth.uid(), 'scope.request', 'a0000000-0000-4000-8000-00000000000a')$$, '42501', NULL, 'customer members cannot file approval requests');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000003-0000-4000-8000-000000000003', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000003-0000-4000-8000-000000000003","role":"authenticated"}', true);
SELECT throws_ok($$INSERT INTO public.approval_requests (id, requested_by, permission_key, organisation_id) VALUES ('00000025-1111-4111-8111-111111111111', auth.uid(), 'scope.request', 'b0000000-0000-4000-8000-00000000000b')$$, '42501', NULL, 'requests cannot be filed into another business');
SELECT throws_ok($$INSERT INTO public.approval_requests (id, requested_by, permission_key, organisation_id, entity_type, entity_id) VALUES ('00000026-1111-4111-8111-111111111111', auth.uid(), 'scope.request', 'a0000000-0000-4000-8000-00000000000a', 'customer', 'c0000000-0000-4000-8000-00000000000b')$$, '23514', NULL, 'requests cannot be filed for a foreign business entity');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000009-0000-4000-8000-000000000009', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000009-0000-4000-8000-000000000009","role":"authenticated"}', true);
SELECT throws_ok($$INSERT INTO public.approval_requests (id, requested_by, permission_key, organisation_id) VALUES ('00000027-1111-4111-8111-111111111111', auth.uid(), 'scope.request', 'b0000000-0000-4000-8000-00000000000b')$$, '42501', NULL, 'multi-business owner cannot file for a business that is not active');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000011-0000-4000-8000-000000000011', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000011-0000-4000-8000-000000000011","role":"authenticated"}', true);
SELECT throws_ok($$INSERT INTO public.approval_requests (id, requested_by, permission_key, organisation_id) VALUES ('00000028-1111-4111-8111-111111111111', auth.uid(), 'scope.request', 'a0000000-0000-4000-8000-00000000000a')$$, '42501', NULL, 'global roles without membership cannot file');
-- Tenant isolation
SELECT is((SELECT count(*)::int FROM public.approval_requests), 0, 'global owner/admin role sees no business requests');
UPDATE public.approval_requests SET status = 'approved', approver_id = auth.uid(), decided_at = now() WHERE id = '00000001-1111-4111-8111-111111111111';
RESET ROLE;
SELECT is((SELECT status FROM public.approval_requests WHERE id = '00000001-1111-4111-8111-111111111111'), 'pending', 'global owner/admin role cannot decide a business request');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000007-0000-4000-8000-000000000007', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000007-0000-4000-8000-000000000007","role":"authenticated"}', true);
SELECT is((SELECT count(*)::int FROM public.approval_requests WHERE organisation_id = 'a0000000-0000-4000-8000-00000000000a'), 0, 'owner of B cannot see requests of A');
UPDATE public.approval_requests SET status = 'approved', approver_id = auth.uid(), decided_at = now() WHERE id = '00000001-1111-4111-8111-111111111111';
RESET ROLE;
SELECT is((SELECT status FROM public.approval_requests WHERE id = '00000001-1111-4111-8111-111111111111'), 'pending', 'owner of B cannot decide a request of A');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000009-0000-4000-8000-000000000009', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000009-0000-4000-8000-000000000009","role":"authenticated"}', true);
UPDATE public.approval_requests SET status = 'approved', approver_id = auth.uid(), decided_at = now() WHERE id = '00000003-1111-4111-8111-111111111111';
RESET ROLE;
SELECT is((SELECT status FROM public.approval_requests WHERE id = '00000003-1111-4111-8111-111111111111'), 'pending', 'multi-business owner cannot decide for B while A is active');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000009-0000-4000-8000-000000000009', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000009-0000-4000-8000-000000000009","role":"authenticated"}', true);
SELECT lives_ok($$SELECT public.set_active_organisation('b0000000-0000-4000-8000-00000000000b')$$, 'multi-business owner switches active business to B');
UPDATE public.approval_requests SET status = 'approved', approver_id = auth.uid(), decided_at = now() WHERE id = '00000003-1111-4111-8111-111111111111';
RESET ROLE;
SELECT is((SELECT status FROM public.approval_requests WHERE id = '00000003-1111-4111-8111-111111111111'), 'approved', 'multi-business owner decides for B once B is the active business');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000001-0000-4000-8000-000000000001', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000001-0000-4000-8000-000000000001","role":"authenticated"}', true);
UPDATE public.approval_requests SET status = 'approved', approver_id = auth.uid(), decided_at = now() WHERE id = '00000001-1111-4111-8111-111111111111';
RESET ROLE;
SELECT is((SELECT status FROM public.approval_requests WHERE id = '00000001-1111-4111-8111-111111111111'), 'approved', 'owner decides a request in their own active business');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000003-0000-4000-8000-000000000003', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000003-0000-4000-8000-000000000003","role":"authenticated"}', true);
UPDATE public.approval_requests SET status = 'approved', approver_id = auth.uid(), decided_at = now() WHERE id = '00000002-1111-4111-8111-111111111111';
RESET ROLE;
SELECT is((SELECT status FROM public.approval_requests WHERE id = '00000002-1111-4111-8111-111111111111'), 'pending', 'requester role cannot decide');
-- Legacy rows fail closed
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000001-0000-4000-8000-000000000001', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000001-0000-4000-8000-000000000001","role":"authenticated"}', true);
SELECT lives_ok($$UPDATE public.approval_requests SET status = 'approved', approver_id = auth.uid(), decided_at = now() WHERE id = '00000009-1111-4111-8111-111111111111'$$, 'legacy decision attempt is refused quietly by policy, not by a later error');
RESET ROLE;
SELECT is((SELECT status FROM public.approval_requests WHERE id = '00000009-1111-4111-8111-111111111111'), 'pending', 'legacy request without a business cannot be decided');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000001-0000-4000-8000-000000000001', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000001-0000-4000-8000-000000000001","role":"authenticated"}', true);
SELECT is((SELECT count(*)::int FROM public.approval_requests WHERE id = '00000009-1111-4111-8111-111111111111'), 0, 'legacy request is not visible to any business approver');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000003-0000-4000-8000-000000000003', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000003-0000-4000-8000-000000000003","role":"authenticated"}', true);
SELECT is((SELECT count(*)::int FROM public.approval_requests WHERE id = '00000009-1111-4111-8111-111111111111'), 1, 'legacy request stays visible to its requester');
RESET ROLE;
SELECT throws_ok($$UPDATE public.approval_requests SET status = 'approved', approver_id = '00000001-0000-4000-8000-000000000001', decided_at = now() WHERE id = '00000009-1111-4111-8111-111111111111'$$, '23514', NULL, 'even privileged writes cannot decide a legacy request without assigning a business');
-- Delegated authority
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000010-0000-4000-8000-000000000010', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000010-0000-4000-8000-000000000010","role":"authenticated"}', true);
UPDATE public.approval_requests SET status = 'approved', approver_id = auth.uid(), decided_at = now() WHERE id = '00000004-1111-4111-8111-111111111111';
RESET ROLE;
SELECT is((SELECT status FROM public.approval_requests WHERE id = '00000004-1111-4111-8111-111111111111'), 'pending', 'A admin cannot decide for B without a delegation');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000008-0000-4000-8000-000000000008', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000008-0000-4000-8000-000000000008","role":"authenticated"}', true);
SELECT throws_ok($$SELECT public.grant_approval_delegation('00000010-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-00000000000a', 'cover')$$, '42501', NULL, 'non-approver cannot grant a delegation');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000007-0000-4000-8000-000000000007', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000007-0000-4000-8000-000000000007","role":"authenticated"}', true);
SELECT throws_ok($$SELECT public.grant_approval_delegation('00000007-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-00000000000a', 'self')$$, '23514', NULL, 'approver cannot delegate to themselves');
SELECT throws_ok($$SELECT public.grant_approval_delegation('00000003-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-00000000000a', 'cover')$$, '23514', NULL, 'delegate must be an owner/admin of their home business');
SELECT lives_ok($$SELECT public.grant_approval_delegation('00000010-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-00000000000a', 'holiday cover')$$, 'B owner grants A admin an explicit delegation');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000010-0000-4000-8000-000000000010', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000010-0000-4000-8000-000000000010","role":"authenticated"}', true);
UPDATE public.approval_requests SET status = 'approved', approver_id = auth.uid(), decided_at = now() WHERE id = '00000004-1111-4111-8111-111111111111';
RESET ROLE;
SELECT is((SELECT status FROM public.approval_requests WHERE id = '00000004-1111-4111-8111-111111111111'), 'approved', 'delegate decides a B request from their home business');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000010-0000-4000-8000-000000000010', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000010-0000-4000-8000-000000000010","role":"authenticated"}', true);
SELECT throws_ok($$INSERT INTO public.approval_requests (id, requested_by, permission_key, organisation_id) VALUES ('00000029-1111-4111-8111-111111111111', auth.uid(), 'scope.request', 'b0000000-0000-4000-8000-00000000000b')$$, '42501', NULL, 'delegation grants no right to file requests in B');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000007-0000-4000-8000-000000000007', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000007-0000-4000-8000-000000000007","role":"authenticated"}', true);
SELECT lives_ok($$SELECT public.revoke_approval_delegation((SELECT id FROM public.approval_delegations WHERE delegate_user_id = '00000010-0000-4000-8000-000000000010' AND revoked_at IS NULL))$$, 'B owner revokes the delegation');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000010-0000-4000-8000-000000000010', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000010-0000-4000-8000-000000000010","role":"authenticated"}', true);
UPDATE public.approval_requests SET status = 'approved', approver_id = auth.uid(), decided_at = now() WHERE id = '00000005-1111-4111-8111-111111111111';
RESET ROLE;
SELECT is((SELECT status FROM public.approval_requests WHERE id = '00000005-1111-4111-8111-111111111111'), 'pending', 'revoked delegation decides nothing');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000007-0000-4000-8000-000000000007', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000007-0000-4000-8000-000000000007","role":"authenticated"}', true);
SELECT public.grant_approval_delegation('00000002-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-00000000000a', 'short cover', now() + interval '1 hour');
RESET ROLE;
UPDATE public.approval_delegations SET expires_at = now() - interval '1 second' WHERE delegate_user_id = '00000002-0000-4000-8000-000000000002';
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000002-0000-4000-8000-000000000002', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000002-0000-4000-8000-000000000002","role":"authenticated"}', true);
UPDATE public.approval_requests SET status = 'approved', approver_id = auth.uid(), decided_at = now() WHERE id = '00000006-1111-4111-8111-111111111111';
RESET ROLE;
SELECT is((SELECT status FROM public.approval_requests WHERE id = '00000006-1111-4111-8111-111111111111'), 'pending', 'expired delegation decides nothing');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000007-0000-4000-8000-000000000007', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000007-0000-4000-8000-000000000007","role":"authenticated"}', true);
SELECT public.grant_approval_delegation('00000001-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-00000000000a', 'cover');
RESET ROLE;
UPDATE public.organisation_memberships SET role = 'office' WHERE user_id = '00000001-0000-4000-8000-000000000001' AND organisation_id = 'a0000000-0000-4000-8000-00000000000a';
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000001-0000-4000-8000-000000000001', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000001-0000-4000-8000-000000000001","role":"authenticated"}', true);
UPDATE public.approval_requests SET status = 'approved', approver_id = auth.uid(), decided_at = now() WHERE id = '00000007-1111-4111-8111-111111111111';
RESET ROLE;
SELECT is((SELECT status FROM public.approval_requests WHERE id = '00000007-1111-4111-8111-111111111111'), 'pending', 'delegate who lost owner/admin at home decides nothing');
SELECT is((SELECT count(*)::int FROM public.system_events WHERE name IN ('approval.delegation.granted', 'approval.delegation.revoked')), 4,
  'every delegation grant and revocation is recorded');

-- Renewal after expiry (review follow-up 1). The lapsed row for delegate 2 is
-- still open (unrevoked); a new grant closes it and replaces it atomically.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000007-0000-4000-8000-000000000007', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000007-0000-4000-8000-000000000007","role":"authenticated"}', true);
SELECT lives_ok($$SELECT public.grant_approval_delegation('00000002-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-00000000000a', 'renewed cover', now() + interval '1 day')$$, 'an expired delegation can be renewed by a new grant');
RESET ROLE;
SELECT is((SELECT closed_reason FROM public.approval_delegations WHERE delegate_user_id = '00000002-0000-4000-8000-000000000002' AND reason = 'short cover'), 'expired_renewed', 'renewal closes the lapsed row as expired_renewed');
SELECT is((SELECT count(*)::int FROM public.approval_delegations WHERE organisation_id = 'b0000000-0000-4000-8000-00000000000b' AND delegate_user_id = '00000002-0000-4000-8000-000000000002' AND revoked_at IS NULL), 1, 'exactly one open delegation per business and delegate after renewal');
SELECT is((SELECT count(*)::int FROM public.system_events WHERE name = 'approval.delegation.expired_closed'
            AND payload->>'replaced_by' = (SELECT id::text FROM public.approval_delegations WHERE delegate_user_id = '00000002-0000-4000-8000-000000000002' AND revoked_at IS NULL)), 1,
  'closing the lapsed row is audited once and names its replacement');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000002-0000-4000-8000-000000000002', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000002-0000-4000-8000-000000000002","role":"authenticated"}', true);
UPDATE public.approval_requests SET status = 'approved', approver_id = auth.uid(), decided_at = now() WHERE id = '00000006-1111-4111-8111-111111111111';
RESET ROLE;
SELECT is((SELECT status FROM public.approval_requests WHERE id = '00000006-1111-4111-8111-111111111111'), 'approved', 'renewed delegation decides again');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000007-0000-4000-8000-000000000007', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000007-0000-4000-8000-000000000007","role":"authenticated"}', true);
SELECT throws_ok($$SELECT public.grant_approval_delegation('00000002-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-00000000000a', 'overlap')$$, '23505', NULL, 'a live delegation must be revoked before a new grant');

-- Idempotent revocation (review follow-up 2): one transition, one event.
SELECT is(public.revoke_approval_delegation((SELECT id FROM public.approval_delegations WHERE delegate_user_id = '00000002-0000-4000-8000-000000000002' AND revoked_at IS NULL)), true, 'first revoke performs the transition');
SELECT is(public.revoke_approval_delegation((SELECT id FROM public.approval_delegations WHERE delegate_user_id = '00000002-0000-4000-8000-000000000002' AND reason = 'renewed cover')), false, 'repeat revoke is a no-op');
SELECT is(public.revoke_approval_delegation((SELECT id FROM public.approval_delegations WHERE delegate_user_id = '00000010-0000-4000-8000-000000000010')), false, 'revoking a long-revoked delegation is a no-op');
RESET ROLE;
SELECT is((SELECT count(*)::int FROM public.system_events WHERE name = 'approval.delegation.revoked'
            AND payload->>'delegation_id' = (SELECT id::text FROM public.approval_delegations WHERE delegate_user_id = '00000002-0000-4000-8000-000000000002' AND reason = 'renewed cover')), 1,
  'repeated revokes write exactly one revocation event');
SELECT is((SELECT closed_reason FROM public.approval_delegations WHERE delegate_user_id = '00000002-0000-4000-8000-000000000002' AND reason = 'renewed cover'), 'revoked', 'revoked row records why it closed');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000008-0000-4000-8000-000000000008', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000008-0000-4000-8000-000000000008","role":"authenticated"}', true);
SELECT throws_ok($$SELECT public.revoke_approval_delegation((SELECT id FROM public.approval_delegations WHERE delegate_user_id = '00000010-0000-4000-8000-000000000010'))$$, '42501', NULL, 'authority is checked even when the delegation is already closed');
RESET ROLE;
SELECT * FROM finish();
ROLLBACK;
