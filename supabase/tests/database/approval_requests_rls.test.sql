BEGIN;

SELECT plan(12);

INSERT INTO auth.users (id, email) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'approval-owner@example.test'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'approval-requester@example.test'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'approval-office@example.test'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'approval-admin@example.test')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.user_roles (user_id, role) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'owner'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'office'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;

-- MIG-0087: approvals are scoped to a business. Same four actors, now members
-- of one business with the same roles, acting under it as the active context.
INSERT INTO public.organisations (id, slug, name) VALUES
  ('e0000000-0000-4000-8000-000000000001', 'approval-rls-business', 'Approval RLS Business');
INSERT INTO public.organisation_memberships (organisation_id, user_id, role) VALUES
  ('e0000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'owner'),
  ('e0000000-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'tradie'),
  ('e0000000-0000-4000-8000-000000000001', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'office'),
  ('e0000000-0000-4000-8000-000000000001', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'admin');
INSERT INTO public.organisation_active_context (user_id, organisation_id)
SELECT u, 'e0000000-0000-4000-8000-000000000001'::uuid FROM unnest(ARRAY[
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd']::uuid[]) AS u;
INSERT INTO public.permissions (key, module, action, requires_approval) VALUES
  ('legitimate.pending', 'approval_rls', 'test', true),
  ('forged.approval', 'approval_rls', 'test', true),
  ('forged.reason', 'approval_rls', 'test', true);
INSERT INTO public.role_permissions (role, permission_id, requires_approval)
SELECT 'admin', id, true FROM public.permissions WHERE module = 'approval_rls';

INSERT INTO public.approval_requests (id, requested_by, permission_key, organisation_id) VALUES
  ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'self.test', 'e0000000-0000-4000-8000-000000000001'),
  ('22222222-2222-4222-8222-222222222222', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'independent.test', 'e0000000-0000-4000-8000-000000000001'),
  ('33333333-3333-4333-8333-333333333333', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'admin.test', 'e0000000-0000-4000-8000-000000000001');

SELECT ok(
  has_column_privilege('authenticated', 'public.approval_requests', 'status', 'UPDATE'),
  'authenticated can update decision fields'
);
SELECT ok(
  NOT has_column_privilege('authenticated', 'public.approval_requests', 'permission_key', 'UPDATE'),
  'authenticated cannot rewrite request intent'
);

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', true);
SELECT set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}', true);
UPDATE public.approval_requests
SET status = 'approved', approver_id = auth.uid(), decided_at = now()
WHERE id = '11111111-1111-4111-8111-111111111111';
-- Exercise an actor admitted by the original staff INSERT policy, so these
-- negatives prove pending-only checks rather than an unrelated staff denial.
SELECT set_config('request.jwt.claim.sub', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', true);
SELECT set_config('request.jwt.claims', '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated"}', true);
SELECT ok(
  public.can_request_approval_in('e0000000-0000-4000-8000-000000000001', 'legitimate.pending'),
  'INSERT cases use a baseline-authorized staff actor'
);
SELECT lives_ok(
  $$INSERT INTO public.approval_requests (id, requested_by, permission_key, organisation_id)
    VALUES ('66666666-6666-4666-8666-666666666666',
      'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'legitimate.pending', 'e0000000-0000-4000-8000-000000000001')$$,
  'staff can insert a legitimate pending request'
);
-- Direct authenticated INSERT must not manufacture an approved decision.
SELECT throws_ok(
  $$INSERT INTO public.approval_requests
    (id, requested_by, permission_key, status, approver_id, decided_at, organisation_id)
    VALUES ('44444444-4444-4444-8444-444444444444',
      'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'forged.approval',
      'approved', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', now(), 'e0000000-0000-4000-8000-000000000001')$$,
  '42501', NULL, 'direct forged approved INSERT is denied'
);
SELECT throws_ok(
  $$INSERT INTO public.approval_requests
    (id, requested_by, permission_key, status, decision_reason, organisation_id)
    VALUES ('55555555-5555-4555-8555-555555555555',
      'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'forged.reason',
      'pending', 'prewritten decision', 'e0000000-0000-4000-8000-000000000001')$$,
  '42501', NULL, 'pending INSERT cannot prewrite decision fields'
);
RESET ROLE;
SELECT is(
  (SELECT status FROM public.approval_requests WHERE id = '11111111-1111-4111-8111-111111111111'),
  'pending',
  'owner cannot decide own request'
);

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', true);
SELECT set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}', true);
UPDATE public.approval_requests
SET status = 'approved', approver_id = auth.uid(), decided_at = now()
WHERE id = '22222222-2222-4222-8222-222222222222';
RESET ROLE;
SELECT is(
  (SELECT status FROM public.approval_requests WHERE id = '22222222-2222-4222-8222-222222222222'),
  'pending',
  'non-approver role cannot decide a request'
);

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', true);
SELECT set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}', true);
SELECT throws_ok(
  $$UPDATE public.approval_requests
    SET status = 'approved', approver_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', decided_at = now()
    WHERE id = '22222222-2222-4222-8222-222222222222'$$,
  '42501',
  NULL,
  'decision approver must match the authenticated actor'
);
UPDATE public.approval_requests
SET status = 'approved', approver_id = auth.uid(), decided_at = now()
WHERE id = '22222222-2222-4222-8222-222222222222';
SELECT is(
  (SELECT status FROM public.approval_requests WHERE id = '22222222-2222-4222-8222-222222222222'),
  'approved',
  'independent owner can decide a pending request'
);
UPDATE public.approval_requests
SET status = 'rejected', approver_id = auth.uid(), decided_at = now()
WHERE id = '22222222-2222-4222-8222-222222222222';
RESET ROLE;
SELECT is(
  (SELECT status FROM public.approval_requests WHERE id = '22222222-2222-4222-8222-222222222222'),
  'approved',
  'decided request cannot be decided a second time'
);

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', true);
SELECT set_config('request.jwt.claims', '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated"}', true);
UPDATE public.approval_requests
SET status = 'rejected', approver_id = auth.uid(), decided_at = now()
WHERE id = '33333333-3333-4333-8333-333333333333';
RESET ROLE;
SELECT is(
  (SELECT status FROM public.approval_requests WHERE id = '33333333-3333-4333-8333-333333333333'),
  'rejected',
  'independent admin can decide a pending request'
);

SELECT * FROM finish();
ROLLBACK;
