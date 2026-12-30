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
  ResumeSectionType,
  ResumeSectionWithItems,
  SkillCategoryWithSkills,
} from "@/lib/types/portfolio";
import { stripHtmlToMarkdownLinks } from "./links";

export type ResumeJSONSection = {
  section_type: ResumeSectionType;
  title: string;
  is_visible: boolean;
  items: {
    title: string;
    subtitle?: string;
    meta_left?: string;
    date_label?: string;
    location?: string;
    url?: string;
    url_label?: string;
    secondary_url?: string;
    secondary_url_label?: string;
    body?: string;
    bullets?: { text: string; sub_bullets?: string[] }[];
    tags?: string[];
    is_visible: boolean;
  }[];
};

export type ResumeExportPayload = {
  schema_version: "1.0";
  _instructions: string;
  exported_at: string;
  resume_meta: {
    name: string;
    target_role: string;
    full_name: string;
    title: string;
    subtitle: string;
    email: string;
    phone: string;
    location: string;
    links: { label: string; url: string; is_visible: boolean }[];
    summary: string;
    summary_visible: boolean;
  };
  sections: ResumeJSONSection[];
};

export function uid(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Exports ONLY the currently open resume into clean, compact JSON
 * ready to copy, modify (add/edit/remove/reorder), and re-import.
 */
export function buildCurrentResumeExportJSON(
  resume: ResumeFull,
): ResumeExportPayload {
  return {
    schema_version: "1.0",
    _instructions:
      "Edit, add, remove, or reorder fields inside resume_meta and sections[]. Set is_visible to true/false to show or hide items or sections. Use [Label](https://example.com) for clickable links and **bold** for emphasis. Valid section_type values: summary, skills, projects, experience, achievements, education, custom. Re-import via Admin -> Resumes -> Import JSON.",
    exported_at: new Date().toISOString(),
    resume_meta: {
      name: resume.name,
      target_role: resume.target_role ?? "",
      full_name: resume.full_name,
      title: resume.title ?? "",
      subtitle: resume.subtitle ?? "",
      email: resume.email ?? "",
      phone: resume.phone ?? "",
      location: resume.location ?? "",
      links: resume.links.map((l) => ({
        label: l.label,
        url: l.url,
        is_visible: l.is_visible,
      })),
      summary: resume.summary ?? "",
      summary_visible: resume.summary_visible,
    },
    sections: resume.sections.map((s) => ({
      section_type: s.section_type,
      title: s.title,
      is_visible: s.is_visible,
      items: s.items.map((item) => ({
        title: item.title,
        subtitle: item.subtitle ?? "",
        meta_left: item.meta_left ?? "",
        date_label: item.date_label ?? "",
        location: item.location ?? "",
        url: item.url ?? "",
        url_label: item.url_label ?? "",
        secondary_url: item.secondary_url ?? "",
        secondary_url_label: item.secondary_url_label ?? "",
        body: item.body ?? "",
        bullets: item.bullets.map((b) => ({
          text: b.text,
          sub_bullets: b.sub_bullets ?? [],
        })),
        tags: item.tags,
        is_visible: item.is_visible,
      })),
    })),
  };
}

export function buildResumeDraftFromPortfolio(params: {
  name: string;
  targetRole: string;
  profile: ProfileRow | null;
  aboutRows: AboutRow[];
  skillCategories: SkillCategoryWithSkills[];
  projects: ProjectRow[];
  experience: ExperienceRow[];
  education: EducationRow[];
  defaultEmail?: string;
  defaultLinks?: { label: string; url: string }[];
}): ResumeFull {
  const resumeId = uid("resume");
  const now = new Date().toISOString();
  const {
    name,
    targetRole,
    profile,
    aboutRows,
    skillCategories,
    projects,
    experience,
    education,
    defaultEmail = "",
    defaultLinks = [],
  } = params;

  const summarySecId = uid("sec");
  const skillsSecId = uid("sec");
  const projectsSecId = uid("sec");
  const expSecId = uid("sec");
  const achSecId = uid("sec");
  const eduSecId = uid("sec");

  const summaryText = profile?.bio
    ? stripHtmlToMarkdownLinks(profile.bio)
    : aboutRows[0]?.description
      ? stripHtmlToMarkdownLinks(aboutRows[0].description)
      : "";

  const links: ResumeLink[] = defaultLinks
    .filter((l) => l.url)
    .map((l) => ({
      id: uid("lnk"),
      label: l.label,
      url: l.url,
      is_visible: true,
    }));

  const sections: ResumeSectionWithItems[] = [
    {
      id: summarySecId,
      resume_id: resumeId,
      section_type: "summary",
      title: "SUMMARY",
      sort_order: 0,
      is_visible: true,
      created_at: now,
      items: [],
    },
    {
      id: skillsSecId,
      resume_id: resumeId,
      section_type: "skills",
      title: "SKILLS",
      sort_order: 1,
      is_visible: true,
      created_at: now,
      items: skillCategories.map((cat, idx): ResumeItemRow => ({
        id: uid("item"),
        resume_id: resumeId,
        section_id: skillsSecId,
        source_type: "skill_category",
        source_id: cat.id,
        title: cat.name,
        subtitle: null,
        meta_left: null,
        date_label: null,
        location: null,
        url: null,
        url_label: null,
        secondary_url: null,
        secondary_url_label: null,
        body: null,
        bullets: [],
        tags: cat.skills.map((s) => s.name),
        sort_order: idx,
        is_visible: cat.is_visible,
        created_at: now,
      })),
    },
    {
      id: projectsSecId,
      resume_id: resumeId,
      section_type: "projects",
      title: "PROJECTS",
      sort_order: 2,
      is_visible: true,
      created_at: now,
      items: projects.map((p, idx): ResumeItemRow => {
        const lines = stripHtmlToMarkdownLinks(p.description)
          .split(/\r?\n/)
          .map((l) => l.replace(/^[-•*]\s*/, "").trim())
          .filter(Boolean);
        return {
          id: uid("item"),
          resume_id: resumeId,
          section_id: projectsSecId,
          source_type: "project",
          source_id: p.id,
          title: p.title,
          subtitle: p.subheading ?? null,
          meta_left: null,
          date_label: p.project_year ?? null,
          location: null,
          url: p.live_url ?? p.github_url ?? null,
          url_label: p.live_url ? "Live" : p.github_url ? "Github" : null,
          secondary_url: p.live_url && p.github_url ? p.github_url : null,
          secondary_url_label: p.live_url && p.github_url ? "Github" : null,
          body: null,
          bullets: lines.map((text): ResumeBullet => ({
            id: uid("b"),
            text,
            sub_bullets: [],
          })),
          tags: [...p.tech_stack],
          sort_order: idx,
          is_visible: p.is_visible,
          created_at: now,
        };
      }),
    },
    {
      id: expSecId,
      resume_id: resumeId,
      section_type: "experience",
      title: "PROFESSIONAL EXPERIENCE",
      sort_order: 3,
      is_visible: true,
      created_at: now,
      items: experience.map((e, idx): ResumeItemRow => {
        const lines = stripHtmlToMarkdownLinks(e.description)
          .split(/\r?\n/)
          .map((l) => l.replace(/^[-•*]\s*/, "").trim())
          .filter(Boolean);
        return {
          id: uid("item"),
          resume_id: resumeId,
          section_id: expSecId,
          source_type: "experience",
          source_id: e.id,
          title: e.role,
          subtitle: e.company,
          meta_left: null,
          date_label: [e.start_year, e.end_year].filter(Boolean).join(" – "),
          location: null,
          url: null,
          url_label: null,
          secondary_url: null,
          secondary_url_label: null,
          body: null,
          bullets: lines.map((text): ResumeBullet => ({
            id: uid("b"),
            text,
            sub_bullets: [],
          })),
          tags: [...e.tech_stack],
          sort_order: idx,
          is_visible: e.is_visible,
          created_at: now,
        };
      }),
    },
    {
      id: achSecId,
      resume_id: resumeId,
      section_type: "achievements",
      title: "ACHIEVEMENTS",
      sort_order: 4,
      is_visible: true,
      created_at: now,
      items: [],
    },
    {
      id: eduSecId,
      resume_id: resumeId,
      section_type: "education",
      title: "EDUCATION",
      sort_order: 5,
      is_visible: true,
      created_at: now,
      items: education.map((ed, idx): ResumeItemRow => ({
        id: uid("item"),
        resume_id: resumeId,
        section_id: eduSecId,
        source_type: "education",
        source_id: ed.id,
        title: ed.institute,
        subtitle: [ed.title, ed.field].filter(Boolean).join(" – "),
        meta_left: ed.score ?? null,
        date_label: [ed.start_year, ed.end_year].filter(Boolean).join(" – "),
        location: null,
        url: null,
        url_label: null,
        secondary_url: null,
        secondary_url_label: null,
        body: null,
        bullets: [],
        tags: [...ed.tech_stack],
        sort_order: idx,
        is_visible: ed.is_visible,
        created_at: now,
      })),
    },
  ];

  return {
    id: resumeId,
    name,
    target_role: targetRole || null,
    full_name: profile?.name ?? "",
    title: profile?.title ?? null,
    subtitle: null,
    email: defaultEmail || null,
    phone: null,
    location: null,
    links,
    summary: summaryText || null,
    summary_visible: true,
    created_at: now,
    updated_at: now,
    sections,
  };
}

const VALID_SECTION_TYPES = new Set<ResumeSectionType>([
  "summary",
  "skills",
  "projects",
  "experience",
  "education",
  "achievements",
  "custom",
]);

function asSectionType(raw: unknown): ResumeSectionType {
  if (typeof raw === "string" && VALID_SECTION_TYPES.has(raw as ResumeSectionType)) {
    return raw as ResumeSectionType;
  }
  return "custom";
}

function asString(raw: unknown): string {
  return typeof raw === "string" ? raw : raw == null ? "" : String(raw);
}

function asNullableString(raw: unknown): string | null {
  const s = asString(raw).trim();
  return s ? s : null;
}

function asStringArray(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((x) => asString(x).trim()).filter(Boolean);
  }
  if (typeof raw === "string" && raw.trim()) {
    return raw
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
  }
  return [];
}

function parseBulletsInput(raw: unknown): ResumeBullet[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((b): ResumeBullet | null => {
      if (typeof b === "string") {
        return { id: uid("b"), text: b, sub_bullets: [] };
      }
      if (b && typeof b === "object") {
        const obj = b as Record<string, unknown>;
        return {
          id: typeof obj.id === "string" && obj.id ? obj.id : uid("b"),
          text: asString(obj.text),
          sub_bullets: asStringArray(obj.sub_bullets),
        };
      }
      return null;
    })
    .filter((b): b is ResumeBullet => b !== null);
}

export function parseImportedResumeJSON(
  rawJsonText: string,
  targetResumeId?: string,
): { draft: ResumeFull; error?: undefined } | { draft?: undefined; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch (err) {
    return {
      error: `Invalid JSON: ${err instanceof Error ? err.message : "Syntax error"}`,
    };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { error: "JSON root must be an object." };
  }

  const root = parsed as Record<string, unknown>;
  const meta =
    root.resume_meta && typeof root.resume_meta === "object"
      ? (root.resume_meta as Record<string, unknown>)
      : root;

  const resumeId = targetResumeId || uid("resume");
  const now = new Date().toISOString();

  const rawLinks = Array.isArray(meta.links) ? meta.links : [];
  const links: ResumeLink[] = rawLinks
    .filter((l): l is Record<string, unknown> => !!l && typeof l === "object")
    .map((l) => ({
      id: typeof l.id === "string" && l.id ? l.id : uid("lnk"),
      label: asString(l.label),
      url: asString(l.url),
      is_visible: l.is_visible !== false,
    }));

  const sections: ResumeSectionWithItems[] = [];

  if (Array.isArray(root.sections)) {
    root.sections.forEach((rawSec, sIdx) => {
      if (!rawSec || typeof rawSec !== "object") return;
      const secObj = rawSec as Record<string, unknown>;
      const secId = uid("sec");
      const sectionType = asSectionType(secObj.section_type ?? secObj.type);
      const rawItems = Array.isArray(secObj.items) ? secObj.items : [];

      const items: ResumeItemRow[] = rawItems
        .filter((it): it is Record<string, unknown> => !!it && typeof it === "object")
        .map((it, iIdx): ResumeItemRow => ({
          id: uid("item"),
          resume_id: resumeId,
          section_id: secId,
          source_type: asNullableString(it.source_type) ?? "custom",
          source_id: null,
          title: asString(it.title),
          subtitle: asNullableString(it.subtitle),
          meta_left: asNullableString(it.meta_left),
          date_label: asNullableString(it.date_label),
          location: asNullableString(it.location),
          url: asNullableString(it.url),
          url_label: asNullableString(it.url_label),
          secondary_url: asNullableString(it.secondary_url),
          secondary_url_label: asNullableString(it.secondary_url_label),
          body: asNullableString(it.body),
          bullets: parseBulletsInput(it.bullets),
          tags: asStringArray(it.tags),
          sort_order: iIdx,
          is_visible: it.is_visible !== false,
          created_at: now,
        }));

      sections.push({
        id: secId,
        resume_id: resumeId,
        section_type: sectionType,
        title: asString(secObj.title) || sectionType.toUpperCase(),
        sort_order: sIdx,
        is_visible: secObj.is_visible !== false,
        created_at: now,
        items,
      });
    });
  }

  return {
    draft: {
      id: resumeId,
      name: asString(meta.name) || "Imported Resume",
      target_role: asNullableString(meta.target_role),
      full_name: asString(meta.full_name) || "Your Name",
      title: asNullableString(meta.title),
      subtitle: asNullableString(meta.subtitle),
      email: asNullableString(meta.email),
      phone: asNullableString(meta.phone),
      location: asNullableString(meta.location),
      links,
      summary: asNullableString(meta.summary),
      summary_visible: meta.summary_visible !== false,
      created_at: now,
      updated_at: now,
      sections,
    },
  };
}
