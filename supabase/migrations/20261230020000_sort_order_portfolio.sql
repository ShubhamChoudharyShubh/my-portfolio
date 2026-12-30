-- =============================================================================
-- Migration: Custom Sort Order for Education, Experience, and Projects
-- Run this script in the Supabase SQL Editor.
-- Safe and idempotent: preserves all existing rows and current ordering.
-- =============================================================================

alter table public.education
  add column if not exists sort_order integer not null default 0;

alter table public.experience
  add column if not exists sort_order integer not null default 0;

alter table public.projects
  add column if not exists sort_order integer not null default 0;

-- Backfill sequential sort_order based on existing newest-first display order
-- (only if all rows currently have sort_order = 0)
do $$
begin
  if (select count(*) from public.education where sort_order <> 0) = 0 then
    with ranked as (
      select id, (row_number() over (order by created_at desc) - 1)::integer as rn
      from public.education
    )
    update public.education e
    set sort_order = ranked.rn
    from ranked
    where e.id = ranked.id;
  end if;

  if (select count(*) from public.experience where sort_order <> 0) = 0 then
    with ranked as (
      select id, (row_number() over (order by created_at desc) - 1)::integer as rn
      from public.experience
    )
    update public.experience e
    set sort_order = ranked.rn
    from ranked
    where e.id = ranked.id;
  end if;

  if (select count(*) from public.projects where sort_order <> 0) = 0 then
    with ranked as (
      select id, (row_number() over (order by created_at desc) - 1)::integer as rn
      from public.projects
    )
    update public.projects p
    set sort_order = ranked.rn
    from ranked
    where p.id = ranked.id;
  end if;
end $$;

create index if not exists education_sort_order_idx
  on public.education (sort_order asc, created_at desc);

create index if not exists experience_sort_order_idx
  on public.experience (sort_order asc, created_at desc);

create index if not exists projects_sort_order_idx
  on public.projects (sort_order asc, created_at desc);
