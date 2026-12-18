-- ============================================================
-- Yudo OT — Supabase schema
-- Run this in Supabase Dashboard → SQL Editor → New query
-- ============================================================

-- ---------- properties ----------
create table if not exists public.properties (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  img         text,
  location    text,
  beds        int  default 0,
  baths       int  default 0,
  area        numeric default 0,
  price       numeric not null default 0,          -- monthly rent (KSh)
  rating      numeric default 0,
  reviews     int default 0,
  type        text default 'House',
  room_type   text,
  county      text,
  town        text,
  locality    text,
  available   boolean default true,
  description text,
  amenities   text[],
  deposit     numeric default 0,
  landlord_id uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------- booking_requests ----------
create table if not exists public.booking_requests (
  id           uuid primary key default gen_random_uuid(),
  property_id  uuid not null references public.properties(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  phone        text,
  move_in_date date,
  message      text,
  status       text not null default 'pending'
               check (status in ('pending','approved','rejected','cancelled')),
  created_at   timestamptz not null default now()
);

create index if not exists idx_booking_property
  on public.booking_requests(property_id);
create index if not exists idx_booking_user
  on public.booking_requests(user_id);
create index if not exists idx_properties_county_town
  on public.properties(county, town);

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.properties       enable row level security;
alter table public.booking_requests enable row level security;

-- properties: anyone can read; authenticated users manage their own listings
create policy "properties_read_all"
  on public.properties for select using (true);

create policy "properties_insert_auth"
  on public.properties for insert to authenticated with check (true);

create policy "properties_update_owner"
  on public.properties for update to authenticated
  using (landlord_id = auth.uid()) with check (landlord_id = auth.uid());

create policy "properties_delete_owner"
  on public.properties for delete to authenticated
  using (landlord_id = auth.uid());

-- booking_requests: users see/create their own; landlords see bookings on their properties
create policy "bookings_select_own"
  on public.booking_requests for select to authenticated
  using (user_id = auth.uid());

create policy "bookings_select_landlord"
  on public.booking_requests for select to authenticated
  using (exists (
    select 1 from public.properties p
    where p.id = booking_requests.property_id and p.landlord_id = auth.uid()
  ));

create policy "bookings_insert_own"
  on public.booking_requests for insert to authenticated
  with check (user_id = auth.uid());

create policy "bookings_update_landlord"
  on public.booking_requests for update to authenticated
  using (exists (
    select 1 from public.properties p
    where p.id = booking_requests.property_id and p.landlord_id = auth.uid()
  ));

-- keep updated_at fresh
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists trg_properties_updated_at on public.properties;
create trigger trg_properties_updated_at
  before update on public.properties
  for each row execute function public.set_updated_at();
