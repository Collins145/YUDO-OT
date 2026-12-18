-- ============================================================
-- Yudo OT — Security hardening (run after 001 and 002)
-- Run this in Supabase Dashboard → SQL Editor → New query
-- ============================================================

-- ------------------------------------------------------------
-- 1. properties: only the owning landlord may insert a listing.
--    The previous policy was `with check (true)`, which let any
--    authenticated user insert a property attributed to someone
--    else (or with an arbitrary landlord_id).
-- ------------------------------------------------------------
drop policy if exists "properties_insert_auth" on public.properties;

create policy "properties_insert_owner"
  on public.properties for insert to authenticated
  with check (landlord_id = auth.uid());

-- ------------------------------------------------------------
-- 2. booking_requests: tenants may cancel (delete) their own
--    pending requests. There was previously no delete policy.
-- ------------------------------------------------------------
drop policy if exists "bookings_delete_own" on public.booking_requests;

create policy "bookings_delete_own"
  on public.booking_requests for delete to authenticated
  using (user_id = auth.uid());

-- ------------------------------------------------------------
-- 3. landlord_notifications: document that inserts are done only
--    by the backend using the service-role key (which bypasses
--    RLS). No insert policy is granted to anon/authenticated —
--    keep it that way so clients can never forge notifications.
--    (select/update for the owning landlord already exist in 002.)
-- ------------------------------------------------------------

-- ------------------------------------------------------------
-- 4. Lock down who can become a landlord: a property's landlord_id
--    must reference the inserting user's own auth id, which the
--    new insert policy above already guarantees. No further change
--    needed for booking_requests (user_id = auth.uid() was already
--    enforced in 001).
-- ------------------------------------------------------------
