REVOKE ALL ON public.approval_requests FROM authenticated;
GRANT SELECT, INSERT ON public.approval_requests TO authenticated;
GRANT UPDATE (status, decision_reason, approver_id, decided_at)
  ON public.approval_requests TO authenticated;

DROP POLICY IF EXISTS "approvals update owner_admin" ON public.approval_requests;
CREATE POLICY "approvals decide pending independent owner_admin"
  ON public.approval_requests FOR UPDATE TO authenticated
  USING (
    status = 'pending'
    AND requested_by <> auth.uid()
    AND (
      public.has_role(auth.uid(), 'owner')
      OR public.has_role(auth.uid(), 'admin')
    )
  )
  WITH CHECK (
    status IN ('approved', 'rejected')
    AND requested_by <> auth.uid()
    AND approver_id = auth.uid()
    AND decided_at IS NOT NULL
    AND (
      public.has_role(auth.uid(), 'owner')
      OR public.has_role(auth.uid(), 'admin')
    )
  );

-- A requester must not manufacture an already-decided row and bypass UPDATE RLS.
DROP POLICY IF EXISTS "approvals insert by staff" ON public.approval_requests;
CREATE POLICY "approvals insert pending by staff"
  ON public.approval_requests FOR INSERT TO authenticated
  WITH CHECK (
    requested_by = auth.uid()
    AND public.is_staff(auth.uid())
    AND status = 'pending'
    AND approver_id IS NULL
    AND decided_at IS NULL
    AND decision_reason IS NULL
  );
