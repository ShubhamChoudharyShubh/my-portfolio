-- =============================================================================
-- Migration: Merge Profile + About with Versioned Title & Description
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

-- Enforce single active version at the database level:
-- whenever a row is inserted/updated with is_active = true, hide all other rows.
create or replace function public.ensure_single_active_about()
returns trigger
language plpgsql
as $$
begin
  if new.is_active = true then
    update public.about
    set is_active = false
    where id <> new.id
      and is_active = true;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_single_active_about on public.about;
create trigger trg_single_active_about
  before insert or update of is_active on public.about
  for each row
  when (new.is_active = true)
  execute function public.ensure_single_active_about();

create index if not exists about_is_active_idx on public.about (is_active, created_at desc);

-- Replace public SELECT policy so hidden versions stay admin-only
drop policy if exists "about_select_public" on public.about;
create policy "about_select_public"
  on public.about for select
  using (
    is_active = true
    or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );
