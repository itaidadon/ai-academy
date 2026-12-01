-- AI Academy: learner profiles and saved progress.
-- We store only: the email (inside Supabase Auth), an age range, and lesson/project progress.
-- Deleting a user in Supabase Auth deletes their rows here too (on delete cascade).

-- 1. Profiles: one row per learner, made right after their first sign-in.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  age_range text not null check (age_range in ('13-15', '16-17', '18+')),
  created_at timestamptz not null default now()
);

-- 2. Progress: one row per lesson or project the learner has touched.
create table public.progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  item_type text not null check (item_type in ('lesson', 'project')),
  item_slug text not null check (char_length(item_slug) between 1 and 100),
  data jsonb not null default '{}'::jsonb check (char_length(data::text) <= 200000),
  updated_at timestamptz not null default now(),
  primary key (user_id, item_type, item_slug)
);

-- 3. Newest copy wins, also on the server: an update that is older than what is stored is ignored.
--    (Two devices can sync in any order without an old copy overwriting a newer one.)
create or replace function public.progress_keep_newest()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.updated_at < old.updated_at then
    return old;
  end if;
  return new;
end;
$$;

create trigger progress_keep_newest
before update on public.progress
for each row execute function public.progress_keep_newest();

-- 4. Row Level Security: a signed-in learner can only see and change their own rows.
--    Visitors who are not signed in (anon) get nothing.
alter table public.profiles enable row level security;
alter table public.progress enable row level security;

revoke all on table public.profiles from anon, authenticated;
revoke all on table public.progress from anon, authenticated;
grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.progress to authenticated;

create policy "profiles: read own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles: add own" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles: change own" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "profiles: delete own" on public.profiles
  for delete to authenticated using ((select auth.uid()) = id);

create policy "progress: read own" on public.progress
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "progress: add own" on public.progress
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "progress: change own" on public.progress
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "progress: delete own" on public.progress
  for delete to authenticated using ((select auth.uid()) = user_id);
