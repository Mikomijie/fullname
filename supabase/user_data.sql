-- Run this once in Supabase: SQL Editor > New query > paste > Run.
-- It stores each signed-in student's notes and progress so they follow them to another device.
create table if not exists public.user_data (
  user_id uuid not null references auth.users (id) on delete cascade,
  k text not null,
  v text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, k)
);
alter table public.user_data enable row level security;

drop policy if exists "own rows read" on public.user_data;
drop policy if exists "own rows insert" on public.user_data;
drop policy if exists "own rows update" on public.user_data;
drop policy if exists "own rows delete" on public.user_data;
create policy "own rows read" on public.user_data for select to authenticated using ((select auth.uid()) = user_id);
create policy "own rows insert" on public.user_data for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own rows update" on public.user_data for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows delete" on public.user_data for delete to authenticated using ((select auth.uid()) = user_id);
