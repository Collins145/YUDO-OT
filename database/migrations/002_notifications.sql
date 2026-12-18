-- ============================================================
-- Yudo OT — Landlord notifications
-- Run this in Supabase Dashboard → SQL Editor → New query
-- ============================================================

create table if not exists public.landlord_notifications (
  id          uuid primary key default gen_random_uuid(),
  landlord_id uuid not null references auth.users(id) on delete cascade,
  property_id uuid references public.properties(id) on delete set null,
  kind        text not null default 'book',
  text        text not null,
  channels    text not null default 'In-app',
  unread      boolean not null default true,
  created_at  timestamptz not null default now()
);

create index if not exists idx_notif_landlord
  on public.landlord_notifications(landlord_id, created_at desc);

alter table public.landlord_notifications enable row level security;

create policy "notifs_select_landlord"
  on public.landlord_notifications for select to authenticated
  using (landlord_id = auth.uid());

create policy "notifs_update_landlord"
  on public.landlord_notifications for update to authenticated
  using (landlord_id = auth.uid()) with check (landlord_id = auth.uid());
