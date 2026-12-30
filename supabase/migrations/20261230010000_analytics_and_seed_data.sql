-- =============================================================================
-- Migration + Seed SQL:
--   1. Real Analytics table (page_views with country tracking) + RLS
--   2. Sample Skill Categories & Skills (matching uploaded resume)
--   3. Sample Resume Version (matching uploaded Shubham_Resume_81fe912b.pdf)
-- Run manually in the Supabase SQL Editor.
-- Safe & idempotent: won't break existing data or duplicate sample records.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Analytics: public.page_views (works on Vercel, AI Studio, or any host)
--    Vercel automatically sends x-vercel-ip-country header on every request.
-- ---------------------------------------------------------------------------

create table if not exists public.page_views (
  id uuid primary key default gen_random_uuid(),
  path text not null,
  referrer text,
  country_code text not null default 'UN',
  country text not null default 'Unknown',
  visitor_id text not null default 'anon',
  session_id text not null default 'session',
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists page_views_created_at_idx on public.page_views (created_at desc);
create index if not exists page_views_country_idx on public.page_views (country);
create index if not exists page_views_path_idx on public.page_views (path);
create index if not exists page_views_session_idx on public.page_views (session_id);

alter table public.page_views enable row level security;

-- Anyone visiting the public site can record a page view
drop policy if exists "page_views_insert_public" on public.page_views;
create policy "page_views_insert_public"
  on public.page_views for insert
  to anon, authenticated
  with check (true);

-- Only admin can read or delete analytics
drop policy if exists "page_views_select_admin" on public.page_views;
create policy "page_views_select_admin"
  on public.page_views for select
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "page_views_delete_admin" on public.page_views;
create policy "page_views_delete_admin"
  on public.page_views for delete
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- ---------------------------------------------------------------------------
-- 2. Seed Skill Categories & Skills
-- ---------------------------------------------------------------------------

do $$
declare
  v_frontend uuid;
  v_backend uuid;
  v_languages uuid;
  v_cms uuid;
  v_tools uuid;
  v_others uuid;
begin
  -- Frontend
  select id into v_frontend from public.skill_categories where name = 'Frontend' limit 1;
  if v_frontend is null then
    insert into public.skill_categories (name, description, icon, sort_order, is_visible)
    values ('Frontend', 'Responsive UI development and modern web interfaces', 'layout', 0, true)
    returning id into v_frontend;

    insert into public.skills (category_id, name, icon, proficiency, description, sort_order, is_visible) values
      (v_frontend, 'HTML', 'code', 'Expert', 'Semantic & SEO-friendly markup', 0, true),
      (v_frontend, 'CSS', 'palette', 'Expert', 'Flexbox, Grid & responsive layouts', 1, true),
      (v_frontend, 'Bootstrap', 'layers', 'Advanced', 'Fast responsive component systems', 2, true),
      (v_frontend, 'Tailwind', 'sparkles', 'Advanced', 'Utility-first styling', 3, true),
      (v_frontend, 'JS', 'zap', 'Advanced', 'Modern ES6+ interactivity', 4, true),
      (v_frontend, 'ReactJS', 'cpu', 'Intermediate', 'Component-driven SPAs', 5, true);
  end if;

  -- Backend
  select id into v_backend from public.skill_categories where name = 'Backend' limit 1;
  if v_backend is null then
    insert into public.skill_categories (name, description, icon, sort_order, is_visible)
    values ('Backend', 'Server-side logic and relational database architecture', 'server', 1, true)
    returning id into v_backend;

    insert into public.skills (category_id, name, icon, proficiency, description, sort_order, is_visible) values
      (v_backend, 'PHP', 'filecode', 'Advanced', 'Custom backend scripts & WordPress development', 0, true),
      (v_backend, 'MySQL', 'database', 'Advanced', 'Schema design & optimized queries', 1, true);
  end if;

  -- Languages
  select id into v_languages from public.skill_categories where name = 'Languages' limit 1;
  if v_languages is null then
    insert into public.skill_categories (name, description, icon, sort_order, is_visible)
    values ('Languages', 'Core programming and query languages', 'filecode', 2, true)
    returning id into v_languages;

    insert into public.skills (category_id, name, icon, proficiency, sort_order, is_visible) values
      (v_languages, 'JavaScript', 'zap', 'Advanced', 0, true),
      (v_languages, 'PHP', 'code', 'Advanced', 1, true),
      (v_languages, 'SQL', 'database', 'Advanced', 2, true),
      (v_languages, 'C++', 'cpu', 'Intermediate', 3, true);
  end if;

  -- CMS & E-Commerce
  select id into v_cms from public.skill_categories where name = 'CMS & E-Commerce' limit 1;
  if v_cms is null then
    insert into public.skill_categories (name, description, icon, sort_order, is_visible)
    values ('CMS & E-Commerce', 'Client websites, builders, and online stores', 'globe', 3, true)
    returning id into v_cms;

    insert into public.skills (category_id, name, icon, proficiency, sort_order, is_visible) values
      (v_cms, 'WordPress', 'globe', 'Expert', 0, true),
      (v_cms, 'Elementor', 'layout', 'Expert', 1, true),
      (v_cms, 'WooCommerce', 'box', 'Advanced', 2, true);
  end if;

  -- Tools & Version Control
  select id into v_tools from public.skill_categories where name = 'Tools & Version Control' limit 1;
  if v_tools is null then
    insert into public.skill_categories (name, description, icon, sort_order, is_visible)
    values ('Tools & Version Control', 'Development workflow and package management', 'wrench', 4, true)
    returning id into v_tools;

    insert into public.skills (category_id, name, icon, proficiency, sort_order, is_visible) values
      (v_tools, 'Git', 'git', 'Advanced', 0, true),
      (v_tools, 'GitHub', 'git', 'Advanced', 1, true),
      (v_tools, 'VS Code', 'terminal', 'Expert', 2, true),
      (v_tools, 'Composer', 'package', 'Intermediate', 3, true);
  end if;

  -- Others
  select id into v_others from public.skill_categories where name = 'Others' limit 1;
  if v_others is null then
    insert into public.skill_categories (name, description, icon, sort_order, is_visible)
    values ('Others', 'Integrations, UX, and SEO optimization', 'sparkles', 5, true)
    returning id into v_others;

    insert into public.skills (category_id, name, icon, proficiency, sort_order, is_visible) values
      (v_others, 'API Integration', 'workflow', 'Advanced', 0, true),
      (v_others, 'UX/UI Design', 'palette', 'Advanced', 1, true);
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 3. Seed Sample Resume Version (Shubham Choudhary - Full Stack / Web Dev)
-- ---------------------------------------------------------------------------

do $$
declare
  v_resume uuid;
  v_sec_summary uuid;
  v_sec_skills uuid;
  v_sec_projects uuid;
  v_sec_experience uuid;
  v_sec_achievements uuid;
  v_sec_education uuid;
begin
  select id into v_resume from public.resumes where name = 'Full Stack & WordPress Developer' limit 1;
  if v_resume is not null then
    raise notice 'Sample resume already exists — skipping seed.';
    return;
  end if;

  insert into public.resumes (
    name,
    target_role,
    full_name,
    title,
    subtitle,
    email,
    phone,
    location,
    links,
    summary,
    summary_visible
  ) values (
    'Full Stack & WordPress Developer',
    'Full Stack Developer',
    'SHUBHAM CHOUDHARY',
    null,
    null,
    'shubhamchoudharyshubh@gmail.com',
    '+91 7225075700',
    'Bhopal, India',
    '[
      {"id":"lnk-1","label":"Portfolio","url":"https://shubhamchoudhary.in","is_visible":true},
      {"id":"lnk-2","label":"LinkedIn","url":"https://www.linkedin.com/in/shubham-choudhary-shubh/","is_visible":true},
      {"id":"lnk-3","label":"GitHub","url":"https://github.com/ShubhamChoudharyShubh","is_visible":true},
      {"id":"lnk-4","label":"GFG","url":"https://www.geeksforgeeks.org/","is_visible":true}
    ]'::jsonb,
    'Dedicated web developer skilled in JavaScript, PHP, MySQL, and WordPress. Delivered 20+ projects globally, focusing on responsive and scalable solutions. Proficient in both frontend and backend development, ensuring user-friendly and performance-driven outcomes.',
    true
  ) returning id into v_resume;

  -- Sections
  insert into public.resume_sections (resume_id, section_type, title, sort_order, is_visible)
  values (v_resume, 'summary', 'SUMMARY', 0, true) returning id into v_sec_summary;

  insert into public.resume_sections (resume_id, section_type, title, sort_order, is_visible)
  values (v_resume, 'skills', 'SKILLS', 1, true) returning id into v_sec_skills;

  insert into public.resume_sections (resume_id, section_type, title, sort_order, is_visible)
  values (v_resume, 'projects', 'PROJECTS', 2, true) returning id into v_sec_projects;

  insert into public.resume_sections (resume_id, section_type, title, sort_order, is_visible)
  values (v_resume, 'experience', 'PROFESSIONAL EXPERIENCE', 3, true) returning id into v_sec_experience;

  insert into public.resume_sections (resume_id, section_type, title, sort_order, is_visible)
  values (v_resume, 'achievements', 'ACHIEVEMENTS', 4, true) returning id into v_sec_achievements;

  insert into public.resume_sections (resume_id, section_type, title, sort_order, is_visible)
  values (v_resume, 'education', 'EDUCATION', 5, true) returning id into v_sec_education;

  -- Skills items
  insert into public.resume_items (resume_id, section_id, source_type, title, tags, sort_order, is_visible) values
    (v_resume, v_sec_skills, 'skill_category', 'Frontend', '["HTML","CSS","Bootstrap","Tailwind","JS","ReactJS"]'::jsonb, 0, true),
    (v_resume, v_sec_skills, 'skill_category', 'Backend', '["PHP","MySQL"]'::jsonb, 1, true),
    (v_resume, v_sec_skills, 'skill_category', 'Languages', '["JavaScript","PHP","SQL","C++"]'::jsonb, 2, true),
    (v_resume, v_sec_skills, 'skill_category', 'CMS & E-Commerce', '["WordPress","Elementor","WooCommerce."]'::jsonb, 3, true),
    (v_resume, v_sec_skills, 'skill_category', 'Tools & Version Control', '["Git","GitHub","VS Code","Composer"]'::jsonb, 4, true),
    (v_resume, v_sec_skills, 'skill_category', 'Others', '["API Integration","UX/UI Design."]'::jsonb, 5, true);

  -- Project items
  insert into public.resume_items (
    resume_id, section_id, source_type, title, date_label, url, url_label, tags, bullets, sort_order, is_visible
  ) values
    (
      v_resume, v_sec_projects, 'project',
      'Q&A Discussion Board',
      'Nov - Dec 2024',
      'https://github.com/ShubhamChoudharyShubh',
      'Live',
      '["PHP","MySQL","AJAX","HTML","CSS","Bootstrap"]'::jsonb,
      '[
        {"id":"p1-b1","text":"User registration/login, ask and answer questions.","sub_bullets":[]},
        {"id":"p1-b2","text":"Display related questions, organize by categories, and search functionality.","sub_bullets":[]},
        {"id":"p1-b3","text":"Delete own questions and view the latest or user-specific questions.","sub_bullets":[]}
      ]'::jsonb,
      0, true
    ),
    (
      v_resume, v_sec_projects, 'project',
      'Cold Email Generator',
      'Feb - March 2025',
      'https://github.com/ShubhamChoudharyShubh',
      'Github',
      '["Streamlit","Selenium","Tailwind","Bootstrap","Python"]'::jsonb,
      '[
        {"id":"p2-b1","text":"Developed an AI tool for cold email generation, automating web scraping and job-specific email personalization using Python, Streamlit, Selenium, and GROQ API.","sub_bullets":[]},
        {"id":"p2-b2","text":"Generates emails based on your skills and inserted career page or job post link.","sub_bullets":[]}
      ]'::jsonb,
      1, true
    );

  -- Experience items
  insert into public.resume_items (
    resume_id, section_id, source_type, title, date_label, bullets, sort_order, is_visible
  ) values
    (
      v_resume, v_sec_experience, 'experience',
      'Freelance Web Developer',
      'October 2021 – Present',
      '[
        {"id":"e1-b1","text":"Designed and developed 20+ responsive websites for clients across India, France, Bulgaria, and Colombia using HTML, CSS, PHP, MySQL, and WordPress.","sub_bullets":[]},
        {"id":"e1-b2","text":"Improved client engagement with conversion-focused landing pages and SEO-driven content.","sub_bullets":[]},
        {"id":"e1-b3","text":"Notable projects include:","sub_bullets":[
          "[Securigeek (France)](https://securigeek.com): Figma designs transformed into a dynamic WordPress site.",
          "[Casaarev (Colombia)](https://casaarev.com): Hotel booking site with payment gateway integration.",
          "[The Bake Angels (India)](https://thebakeangels.com): E-commerce site for a Delhi bakery for online orders."
        ]}
      ]'::jsonb,
      0, true
    ),
    (
      v_resume, v_sec_experience, 'experience',
      'Upcoming Internship (Offered) – MPSEDC, Govt. of Madhya Pradesh:',
      'Expected July 2025',
      '[
        {"id":"e2-b1","text":"Role in web development and public-sector tech projects","sub_bullets":[]}
      ]'::jsonb,
      1, true
    );

  -- Achievements items
  insert into public.resume_items (
    resume_id, section_id, source_type, title, body, sort_order, is_visible
  ) values
    (
      v_resume, v_sec_achievements, 'custom',
      'Finalist – National Agro Hackathon 2023',
      'Built a farmer support site in 24 hours.',
      0, true
    ),
    (
      v_resume, v_sec_achievements, 'custom',
      'BoardExamsCommunity.in',
      'SEO-driven student platform scaled to 750 daily users with 400% organic growth.',
      1, true
    );

  -- Education item
  insert into public.resume_items (
    resume_id, section_id, source_type, title, subtitle, meta_left, date_label, sort_order, is_visible
  ) values
    (
      v_resume, v_sec_education, 'education',
      'School of Information Technology, RGPV Bhopal',
      'B.Tech – Computer Science and Business Systems',
      'CGPA: 7.2/10',
      'Oct 2021 - June 2025',
      0, true
    );
end $$;
