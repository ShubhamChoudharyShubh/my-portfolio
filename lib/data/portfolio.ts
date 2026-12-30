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
    .select("id, name, title, image_url, created_at")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data as ProfileRow | null;
}

function isMissingAboutVersionColError(
  error: { message?: string; code?: string } | null,
): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  return (
    error.code === "42703" ||
    msg.includes("is_active") ||
    msg.includes("label") ||
    msg.includes("title")
  );
}

export async function fetchAbout(
  supabase: SupabaseClient,
): Promise<AboutRow | null> {
  const activeRes = await supabase
    .from("about")
    .select("id, label, title, description, is_active, created_at")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!activeRes.error) {
    return (activeRes.data as AboutRow | null) ?? null;
  }

  if (isMissingAboutVersionColError(activeRes.error)) {
    const fallback = await supabase
      .from("about")
      .select("id, description, created_at")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (fallback.error) throw fallback.error;
    return fallback.data
      ? ({
          ...fallback.data,
          is_active: true,
        } as AboutRow)
      : null;
  }

  throw activeRes.error;
}

export async function fetchAboutVersions(
  supabase: SupabaseClient,
): Promise<AboutRow[]> {
  const res = await supabase
    .from("about")
    .select("id, label, title, description, is_active, created_at")
    .order("is_active", { ascending: false })
    .order("created_at", { ascending: false });

  if (!res.error) {
    return (res.data ?? []).map((row) => ({
      ...row,
      is_active: Boolean(row.is_active),
    })) as AboutRow[];
  }

  if (isMissingAboutVersionColError(res.error)) {
    const fallback = await supabase
      .from("about")
      .select("id, description, created_at")
      .order("created_at", { ascending: false });
    if (fallback.error) throw fallback.error;
    return (fallback.data ?? []).map((row, idx) => ({
      ...row,
      is_active: idx === 0,
    })) as AboutRow[];
  }

  throw res.error;
}

function isMissingSortOrderError(error: { message?: string; code?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42703" ||
    Boolean(error.message?.toLowerCase().includes("sort_order"))
  );
}

async function fetchOrderedPortfolioTable(
  supabase: SupabaseClient,
  table: "education" | "experience" | "projects",
  onlyVisible: boolean,
) {
  let query = supabase
    .from(table)
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (onlyVisible) {
    query = query.eq("is_visible", true);
  }

  const res = await query;
  if (!res.error) return res.data ?? [];

  if (isMissingSortOrderError(res.error)) {
    let fallbackQuery = supabase
      .from(table)
      .select("*")
      .order("created_at", { ascending: false });
    if (onlyVisible) {
      fallbackQuery = fallbackQuery.eq("is_visible", true);
    }
    const fallback = await fallbackQuery;
    if (fallback.error) throw fallback.error;
    return fallback.data ?? [];
  }

  throw res.error;
}

export async function fetchEducation(
  supabase: SupabaseClient,
  onlyVisible = true,
): Promise<EducationRow[]> {
  const data = await fetchOrderedPortfolioTable(supabase, "education", onlyVisible);
  return data.map((row) => ({
    ...row,
    tech_stack: normalizeStringArray(row.tech_stack),
    is_visible: row.is_visible !== false,
    sort_order: typeof row.sort_order === "number" ? row.sort_order : 0,
  })) as EducationRow[];
}

export async function fetchExperience(
  supabase: SupabaseClient,
  onlyVisible = true,
): Promise<ExperienceRow[]> {
  const data = await fetchOrderedPortfolioTable(supabase, "experience", onlyVisible);
  return data.map((row) => ({
    ...row,
    tech_stack: normalizeStringArray(row.tech_stack),
    is_visible: row.is_visible !== false,
    sort_order: typeof row.sort_order === "number" ? row.sort_order : 0,
  })) as ExperienceRow[];
}

export async function fetchProjects(
  supabase: SupabaseClient,
  onlyVisible = true,
): Promise<ProjectRow[]> {
  const data = await fetchOrderedPortfolioTable(supabase, "projects", onlyVisible);
  return data.map((row) => ({
    ...row,
    tech_stack: normalizeStringArray(row.tech_stack),
    is_visible: row.is_visible !== false,
    sort_order: typeof row.sort_order === "number" ? row.sort_order : 0,
  })) as ProjectRow[];
}

export async function fetchProjectsPaginated(
  supabase: SupabaseClient,
  options: {
    page?: number;
    pageSize?: number;
    category?: string;
    onlyVisible?: boolean;
  } = {},
): Promise<{
  projects: ProjectRow[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  categories: string[];
}> {
  const pageSize = Math.max(1, options.pageSize ?? 6);
  const onlyVisible = options.onlyVisible ?? true;
  const requestedPage = Math.max(1, Math.floor(options.page ?? 1));
  const category =
    options.category && options.category !== "All" ? options.category : "All";

  // Fetch only category strings to populate filter tabs without loading full rows
  let catQuery = supabase.from("projects").select("category");
  if (onlyVisible) {
    catQuery = catQuery.eq("is_visible", true);
  }

  const runPageQuery = async (targetPage: number, useSortOrder: boolean) => {
    const from = (targetPage - 1) * pageSize;
    const to = from + pageSize - 1;
    let query = supabase
      .from("projects")
      .select("*", { count: "exact" });

    if (onlyVisible) {
      query = query.eq("is_visible", true);
    }
    if (category !== "All") {
      query = query.eq("category", category);
    }
    if (useSortOrder) {
      query = query
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
    } else {
      query = query.order("created_at", { ascending: false });
    }
    return query.range(from, to);
  };

  let useSortOrder = true;
  let [catRes, res] = await Promise.all([
    catQuery,
    runPageQuery(requestedPage, useSortOrder),
  ]);

  if (catRes.error) throw catRes.error;
  const uniqueCategories = Array.from(
    new Set(
      (catRes.data ?? [])
        .map((row) => (row as { category?: string | null }).category)
        .filter((c): c is string => Boolean(c)),
    ),
  ).sort((a, b) => a.localeCompare(b));
  const categories = ["All", ...uniqueCategories];

  if (res.error && isMissingSortOrderError(res.error)) {
    useSortOrder = false;
    res = await runPageQuery(requestedPage, useSortOrder);
  }
  if (res.error) throw res.error;

  const totalCount = res.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  let activePage = requestedPage;

  if (requestedPage > totalPages && totalCount > 0) {
    activePage = totalPages;
    res = await runPageQuery(activePage, useSortOrder);
    if (res.error) throw res.error;
  }

  const projects = (res.data ?? []).map((row) => ({
    ...row,
    tech_stack: normalizeStringArray(row.tech_stack),
    is_visible: row.is_visible !== false,
    sort_order: typeof row.sort_order === "number" ? row.sort_order : 0,
  })) as ProjectRow[];

  return {
    projects,
    totalCount,
    page: activePage,
    pageSize,
    totalPages,
    categories,
  };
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

  const skillQuery = supabase
    .from("skills")
    .select("id, category_id, name, sort_order, created_at")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (onlyVisible) {
    catQuery = catQuery.eq("is_visible", true);
  }

  const [catsRes, skillsRes] = await Promise.all([catQuery, skillQuery]);
  if (catsRes.error) throw catsRes.error;
  if (skillsRes.error) throw skillsRes.error;

  const categories = (catsRes.data ?? []) as SkillCategoryRow[];
  const skills = (skillsRes.data ?? []) as SkillRow[];

  const map = new Map<string, SkillRow[]>();
  for (const skill of skills) {
    const list = map.get(skill.category_id) ?? [];
    list.push(skill);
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
