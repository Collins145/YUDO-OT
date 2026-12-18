-- ============================================================================
-- YOT — Landlord Dashboard access control (run in Supabase SQL editor)
-- ============================================================================
-- This table is the single source of truth for who may open the Landlord
-- Dashboard. Only an admin (service role / SQL editor) can insert or revoke
-- rows — regular users can never self-promote.

create table if not exists public.landlord_access (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  role       text not null default 'landlord'
             check (role in ('landlord', 'caretaker', 'property_manager')),
  revoked    boolean not null default false,
  granted_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

-- Row Level Security: a signed-in user may only read their OWN row.
alter table public.landlord_access enable row level security;

drop policy if exists "landlord_access read own row" on public.landlord_access;
create policy "landlord_access read own row"
  on public.landlord_access
  for select
  to authenticated
  using (user_id = auth.uid());

-- NO insert/update/delete policies for the anon or authenticated roles:
-- only the service role (server-side / SQL editor) can manage access.
revoke insert, update, delete on public.landlord_access from authenticated, anon;

-- Optional helper: automatically add a row when an admin sets the role in
-- user metadata? Not needed — grant access manually like this:
--   insert into public.landlord_access (user_id, role, granted_by)
--   values ('<auth-user-uuid>', 'landlord', '<admin-uuid>');
-- Revoke with:
--   update public.landlord_access set revoked = true where user_id = '<uuid>';

-- ---------------------------------------------------------------------------
-- Also verify in Supabase Auth settings that "Confirm email" is ON, so every
-- new account has a verified email address before it can sign in anywhere.
-- ---------------------------------------------------------------------------
