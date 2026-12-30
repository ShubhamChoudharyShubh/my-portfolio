-- =============================================================================
-- Migration: Cleanup Unused Columns & Policies
-- Run this script in the Supabase SQL Editor after deploying the updated code.
-- Safe and idempotent: keeps all skill names, categories, projects, education,
-- experience, resumes, and analytics intact.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Drop unused columns from public.skills
--    (Skills Admin now manages category icon/description/visibility and stores
--     only comma-separated skill names in public.skills.)
-- ---------------------------------------------------------------------------

-- Update RLS policy first so it no longer references skills.is_visible
drop policy if exists "skills_select_public" on public.skills;
create policy "skills_select_public"
  on public.skills for select
  using (
    exists (
      select 1
      from public.skill_categories c
      where c.id = skills.category_id
        and c.is_visible = true
    )
    or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop index if exists public.skills_visible_idx;

alter table public.skills
  drop column if exists icon,
  drop column if exists proficiency,
  drop column if exists description,
  drop column if exists url,
  drop column if exists is_visible;
