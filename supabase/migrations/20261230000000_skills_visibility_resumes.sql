-- =============================================================================
-- Migration: Skills, Public Visibility, and Multi-Version Resume Management
-- Run this complete script in the Supabase SQL Editor.
-- Safe and idempotent: preserves all existing rows and relationships.
-- Admin check matches existing convention:
--   (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Public Visibility Fields on Existing Tables
-- ---------------------------------------------------------------------------

alter table public.education
  add column if not exists is_visible boolean not null default true;

alter table public.experience
  add column if not exists is_visible boolean not null default true;

alter table public.projects
  add column if not exists is_visible boolean not null default true;

create index if not exists education_is_visible_idx on public.education (is_visible);
create index if not exists experience_is_visible_idx on public.experience (is_visible);
create index if not exists projects_is_visible_idx on public.projects (is_visible);

-- Replace public SELECT policies so hidden rows are only visible to admins.
drop policy if exists "education_select_public" on public.education;
create policy "education_select_public"
  on public.education for select
  using (
    is_visible = true
    or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "experience_select_public" on public.experience;
create policy "experience_select_public"
  on public.experience for select
  using (
    is_visible = true
    or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "projects_select_public" on public.projects;
create policy "projects_select_public"
  on public.projects for select
  using (
    is_visible = true
    or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

-- ---------------------------------------------------------------------------
-- 2. Skill Categories & Skills Tables
-- ---------------------------------------------------------------------------

create table if not exists public.skill_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  icon text,
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.skill_categories(id) on delete cascade,
  name text not null,
  icon text,
  proficiency text,
  description text,
  url text,
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists skill_categories_sort_idx
  on public.skill_categories (sort_order asc, created_at asc);
create index if not exists skill_categories_visible_idx
  on public.skill_categories (is_visible);

create index if not exists skills_category_idx
  on public.skills (category_id);
create index if not exists skills_sort_idx
  on public.skills (sort_order asc, created_at asc);
create index if not exists skills_visible_idx
  on public.skills (is_visible);

alter table public.skill_categories enable row level security;
alter table public.skills enable row level security;

-- skill_categories policies
drop policy if exists "skill_categories_select_public" on public.skill_categories;
create policy "skill_categories_select_public"
  on public.skill_categories for select
  using (
    is_visible = true
    or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "skill_categories_insert_admin" on public.skill_categories;
create policy "skill_categories_insert_admin"
  on public.skill_categories for insert
  to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "skill_categories_update_admin" on public.skill_categories;
create policy "skill_categories_update_admin"
  on public.skill_categories for update
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "skill_categories_delete_admin" on public.skill_categories;
create policy "skill_categories_delete_admin"
  on public.skill_categories for delete
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- skills policies
drop policy if exists "skills_select_public" on public.skills;
create policy "skills_select_public"
  on public.skills for select
  using (
    (
      is_visible = true
      and exists (
        select 1
        from public.skill_categories c
        where c.id = skills.category_id
          and c.is_visible = true
      )
    )
    or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "skills_insert_admin" on public.skills;
create policy "skills_insert_admin"
  on public.skills for insert
  to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "skills_update_admin" on public.skills;
create policy "skills_update_admin"
  on public.skills for update
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "skills_delete_admin" on public.skills;
create policy "skills_delete_admin"
  on public.skills for delete
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- ---------------------------------------------------------------------------
-- 3. Multi-Version Resume Management Tables (Admin-Only)
-- ---------------------------------------------------------------------------

create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  target_role text,
  full_name text not null,
  title text,
  subtitle text,
  email text,
  phone text,
  location text,
  -- Array of { id: string, label: string, url: string, is_visible: boolean }
  links jsonb not null default '[]'::jsonb,
  summary text,
  summary_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.resume_sections (
  id uuid primary key default gen_random_uuid(),
  resume_id uuid not null references public.resumes(id) on delete cascade,
  section_type text not null check (
    section_type in ('summary', 'skills', 'projects', 'experience', 'education', 'achievements', 'custom')
  ),
  title text not null,
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.resume_items (
  id uuid primary key default gen_random_uuid(),
  resume_id uuid not null references public.resumes(id) on delete cascade,
  section_id uuid not null references public.resume_sections(id) on delete cascade,
  source_type text,
  source_id uuid,
  title text not null default '',
  subtitle text,
  meta_left text,
  date_label text,
  location text,
  url text,
  url_label text,
  secondary_url text,
  secondary_url_label text,
  body text,
  -- Array of { id: string, text: string, sub_bullets?: string[] }
  bullets jsonb not null default '[]'::jsonb,
  -- Array of strings (e.g., tech stack or skill names)
  tags jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists resumes_updated_at_idx
  on public.resumes (updated_at desc);
create index if not exists resume_sections_resume_idx
  on public.resume_sections (resume_id, sort_order asc);
create index if not exists resume_items_section_idx
  on public.resume_items (section_id, sort_order asc);
create index if not exists resume_items_resume_idx
  on public.resume_items (resume_id);

-- Auto-update updated_at on resumes
create or replace function public.handle_resumes_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_resumes_updated_at on public.resumes;
create trigger trg_resumes_updated_at
  before update on public.resumes
  for each row
  execute function public.handle_resumes_updated_at();

alter table public.resumes enable row level security;
alter table public.resume_sections enable row level security;
alter table public.resume_items enable row level security;

-- resumes policies (admin-only)
drop policy if exists "resumes_select_admin" on public.resumes;
create policy "resumes_select_admin"
  on public.resumes for select
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "resumes_insert_admin" on public.resumes;
create policy "resumes_insert_admin"
  on public.resumes for insert
  to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "resumes_update_admin" on public.resumes;
create policy "resumes_update_admin"
  on public.resumes for update
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "resumes_delete_admin" on public.resumes;
create policy "resumes_delete_admin"
  on public.resumes for delete
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- resume_sections policies (admin-only)
drop policy if exists "resume_sections_select_admin" on public.resume_sections;
create policy "resume_sections_select_admin"
  on public.resume_sections for select
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "resume_sections_insert_admin" on public.resume_sections;
create policy "resume_sections_insert_admin"
  on public.resume_sections for insert
  to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "resume_sections_update_admin" on public.resume_sections;
create policy "resume_sections_update_admin"
  on public.resume_sections for update
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "resume_sections_delete_admin" on public.resume_sections;
create policy "resume_sections_delete_admin"
  on public.resume_sections for delete
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- resume_items policies (admin-only)
drop policy if exists "resume_items_select_admin" on public.resume_items;
create policy "resume_items_select_admin"
  on public.resume_items for select
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "resume_items_insert_admin" on public.resume_items;
create policy "resume_items_insert_admin"
  on public.resume_items for insert
  to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "resume_items_update_admin" on public.resume_items;
create policy "resume_items_update_admin"
  on public.resume_items for update
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "resume_items_delete_admin" on public.resume_items;
create policy "resume_items_delete_admin"
  on public.resume_items for delete
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
