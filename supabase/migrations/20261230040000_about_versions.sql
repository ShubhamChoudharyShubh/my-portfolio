-- =============================================================================
-- Migration: Merge Profile + About with Versioned Title & Description
--            + Profile Image Storage Bucket ("portfolio")
-- Run this script in the Supabase SQL Editor.
-- Safe and idempotent: preserves existing name, image_url, title, and about copy.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Remove unused bio column from public.profiles
-- ---------------------------------------------------------------------------
alter table public.profiles
  drop column if exists bio;

-- ---------------------------------------------------------------------------
-- 2. Add versioning columns to public.about
--    - label: optional short name (e.g. "WordPress Role", "Full Stack")
--    - title: headline displayed under "About Me" on the public Home page
--    - is_active: only ONE row can be true at a time
-- ---------------------------------------------------------------------------
alter table public.about
  add column if not exists label text,
  add column if not exists title text,
  add column if not exists is_active boolean not null default false;

-- Backfill existing rows once (only if no row is currently active)
do $$
declare
  latest_profile_title text;
  latest_about_id uuid;
begin
  select p.title
    into latest_profile_title
  from public.profiles p
  order by p.created_at desc
  limit 1;

  update public.about
  set
    title = coalesce(title, latest_profile_title),
    label = coalesce(label, nullif(latest_profile_title, ''), 'Default')
  where title is null or label is null;

  if not exists (select 1 from public.about where is_active = true) then
    select id
      into latest_about_id
    from public.about
    order by created_at desc
    limit 1;

    if latest_about_id is not null then
      update public.about
      set is_active = true
      where id = latest_about_id;
    end if;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 3. Enforce single active About version safely (SECURITY DEFINER + no recursion)
-- ---------------------------------------------------------------------------
create or replace function public.ensure_single_active_about()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_active = true and pg_trigger_depth() = 1 then
    update public.about
    set is_active = false
    where id is distinct from new.id
      and is_active = true;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_single_active_about on public.about;
create trigger trg_single_active_about
  after insert or update of is_active on public.about
  for each row
  when (new.is_active = true)
  execute function public.ensure_single_active_about();

create index if not exists about_is_active_idx on public.about (is_active, created_at desc);

-- ---------------------------------------------------------------------------
-- 4. RLS policies for public.about (public reads active only; admin manages all)
-- ---------------------------------------------------------------------------
alter table public.about enable row level security;

drop policy if exists "about_select_public" on public.about;
create policy "about_select_public"
  on public.about for select
  using (
    is_active = true
    or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "about_insert_admin" on public.about;
create policy "about_insert_admin"
  on public.about for insert
  to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "about_update_admin" on public.about;
create policy "about_update_admin"
  on public.about for update
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "about_delete_admin" on public.about;
create policy "about_delete_admin"
  on public.about for delete
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- ---------------------------------------------------------------------------
-- 5. Supabase Storage bucket ("portfolio") for Profile image upload & replace
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio',
  'portfolio',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

drop policy if exists "portfolio_storage_select_public" on storage.objects;
create policy "portfolio_storage_select_public"
  on storage.objects for select
  using (bucket_id = 'portfolio');

drop policy if exists "portfolio_storage_insert_admin" on storage.objects;
create policy "portfolio_storage_insert_admin"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'portfolio'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "portfolio_storage_update_admin" on storage.objects;
create policy "portfolio_storage_update_admin"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'portfolio'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  )
  with check (
    bucket_id = 'portfolio'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "portfolio_storage_delete_admin" on storage.objects;
create policy "portfolio_storage_delete_admin"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'portfolio'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

-- Refresh PostgREST schema cache so new columns work immediately
notify pgrst, 'reload schema';
