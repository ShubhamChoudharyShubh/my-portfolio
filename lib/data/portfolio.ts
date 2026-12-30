import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AboutRow,
  EducationRow,
  ExperienceRow,
  ProfileRow,
  ProjectRow,
  ResumeBullet,
  ResumeFull,
  ResumeItemRow,
  ResumeLink,
  ResumeRow,
  ResumeSectionRow,
  SkillCategoryRow,
  SkillCategoryWithSkills,
  SkillRow,
} from "@/lib/types/portfolio";

export async function fetchProfile(
  supabase: SupabaseClient,
): Promise<ProfileRow | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data as ProfileRow | null;
}

export async function fetchAbout(
  supabase: SupabaseClient,
): Promise<AboutRow | null> {
  const { data, error } = await supabase
    .from("about")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data as AboutRow | null;
}

export async function fetchEducation(
  supabase: SupabaseClient,
  onlyVisible = true,
): Promise<EducationRow[]> {
  let query = supabase
    .from("education")
    .select("*")
    .order("created_at", { ascending: false });

  if (onlyVisible) {
    query = query.eq("is_visible", true);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map((row) => ({
    ...row,
    tech_stack: normalizeStringArray(row.tech_stack),
    is_visible: row.is_visible !== false,
  })) as EducationRow[];
}

export async function fetchExperience(
  supabase: SupabaseClient,
  onlyVisible = true,
): Promise<ExperienceRow[]> {
  let query = supabase
    .from("experience")
    .select("*")
    .order("created_at", { ascending: false });

  if (onlyVisible) {
    query = query.eq("is_visible", true);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map((row) => ({
    ...row,
    tech_stack: normalizeStringArray(row.tech_stack),
    is_visible: row.is_visible !== false,
  })) as ExperienceRow[];
}

export async function fetchProjects(
  supabase: SupabaseClient,
  onlyVisible = true,
): Promise<ProjectRow[]> {
  let query = supabase
    .from("projects")
    .select("*")
    .order("created_at", { ascending: false });

  if (onlyVisible) {
    query = query.eq("is_visible", true);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map((row) => ({
    ...row,
    tech_stack: normalizeStringArray(row.tech_stack),
    is_visible: row.is_visible !== false,
  })) as ProjectRow[];
}

export async function fetchSkillsByCategory(
  supabase: SupabaseClient,
  onlyVisible = true,
): Promise<SkillCategoryWithSkills[]> {
  let catQuery = supabase
    .from("skill_categories")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  let skillQuery = supabase
    .from("skills")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (onlyVisible) {
    catQuery = catQuery.eq("is_visible", true);
    skillQuery = skillQuery.eq("is_visible", true);
  }

  const [catsRes, skillsRes] = await Promise.all([catQuery, skillQuery]);
  if (catsRes.error) throw catsRes.error;
  if (skillsRes.error) throw skillsRes.error;

  const categories = (catsRes.data ?? []) as SkillCategoryRow[];
  const skills = (skillsRes.data ?? []) as SkillRow[];

  const map = new Map<string, SkillRow[]>();
  for (const skill of skills) {
    const list = map.get(skill.category_id) ?? [];
    list.push({
      ...skill,
      is_visible: skill.is_visible !== false,
    });
    map.set(skill.category_id, list);
  }

  return categories.map((cat) => ({
    ...cat,
    is_visible: cat.is_visible !== false,
    skills: map.get(cat.id) ?? [],
  }));
}

export async function fetchResumesFull(
  supabase: SupabaseClient,
): Promise<ResumeFull[]> {
  const [resumesRes, sectionsRes, itemsRes] = await Promise.all([
    supabase
      .from("resumes")
      .select("*")
      .order("updated_at", { ascending: false }),
    supabase
      .from("resume_sections")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("resume_items")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
  ]);

  if (resumesRes.error) throw resumesRes.error;
  if (sectionsRes.error) throw sectionsRes.error;
  if (itemsRes.error) throw itemsRes.error;

  const resumes = (resumesRes.data ?? []) as ResumeRow[];
  const sections = (sectionsRes.data ?? []) as ResumeSectionRow[];
  const items = (itemsRes.data ?? []) as ResumeItemRow[];

  const itemsBySection = new Map<string, ResumeItemRow[]>();
  for (const raw of items) {
    const item: ResumeItemRow = {
      ...raw,
      bullets: normalizeBullets(raw.bullets),
      tags: normalizeStringArray(raw.tags),
      is_visible: raw.is_visible !== false,
    };
    const arr = itemsBySection.get(item.section_id) ?? [];
    arr.push(item);
    itemsBySection.set(item.section_id, arr);
  }

  const sectionsByResume = new Map<string, ResumeFull["sections"]>();
  for (const sec of sections) {
    const list = sectionsByResume.get(sec.resume_id) ?? [];
    list.push({
      ...sec,
      is_visible: sec.is_visible !== false,
      items: itemsBySection.get(sec.id) ?? [],
    });
    sectionsByResume.set(sec.resume_id, list);
  }

  return resumes.map((r) => ({
    ...r,
    links: normalizeLinks(r.links),
    summary_visible: r.summary_visible !== false,
    sections: sectionsByResume.get(r.id) ?? [],
  }));
}

export function normalizeStringArray(raw: unknown): string[] {
  if (raw == null) return [];
  if (Array.isArray(raw)) {
    return raw.map((t) => String(t)).filter((t) => t.length > 0);
  }
  return [];
}

export function normalizeLinks(raw: unknown): ResumeLink[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => !!item && typeof item === "object")
    .map((item, idx) => ({
      id: typeof item.id === "string" && item.id ? item.id : `link-${idx}`,
      label: typeof item.label === "string" ? item.label : "",
      url: typeof item.url === "string" ? item.url : "",
      is_visible: item.is_visible !== false,
    }));
}

export function normalizeBullets(raw: unknown): ResumeBullet[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, idx): ResumeBullet | null => {
      if (typeof item === "string") {
        return { id: `bullet-${idx}`, text: item, sub_bullets: [] };
      }
      if (item && typeof item === "object") {
        const obj = item as Record<string, unknown>;
        return {
          id: typeof obj.id === "string" && obj.id ? obj.id : `bullet-${idx}`,
          text: typeof obj.text === "string" ? obj.text : "",
          sub_bullets: normalizeStringArray(obj.sub_bullets),
        };
      }
      return null;
    })
    .filter((b): b is ResumeBullet => b !== null);
}

export function parseDescriptionLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}
