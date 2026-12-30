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
  portfolio_snapshot?: {
    profile: Pick<ProfileRow, "name" | "title" | "bio" | "image_url"> | null;
    about: string[];
    skills: {
      category: string;
      description?: string | null;
      is_visible: boolean;
      skills: {
        name: string;
        proficiency?: string | null;
        description?: string | null;
        url?: string | null;
        is_visible: boolean;
      }[];
    }[];
    projects: {
      id: string;
      title: string;
      subheading?: string | null;
      description: string;
      tech_stack: string[];
      category: string;
      live_url?: string | null;
      github_url?: string | null;
      project_year?: string | null;
      is_visible: boolean;
    }[];
    experience: {
      id: string;
      role: string;
      company: string;
      description: string;
      start_year: string;
      end_year: string;
      tech_stack: string[];
      is_visible: boolean;
    }[];
    education: {
      id: string;
      title: string;
      institute: string;
      field?: string | null;
      score?: string | null;
      start_year: string;
      end_year: string;
      tech_stack: string[];
      is_visible: boolean;
    }[];
  };
};

export function uid(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function buildPortfolioExportJSON(params: {
  profile: ProfileRow | null;
  aboutRows: AboutRow[];
  skillCategories: SkillCategoryWithSkills[];
  projects: ProjectRow[];
  experience: ExperienceRow[];
  education: EducationRow[];
  currentResume?: ResumeFull | null;
  defaultEmail?: string;
}): ResumeExportPayload {
  const {
    profile,
    aboutRows,
    skillCategories,
    projects,
    experience,
    education,
    currentResume,
    defaultEmail = "",
  } = params;

  const baseResume: ResumeFull = currentResume
    ? currentResume
    : buildResumeDraftFromPortfolio({
        name: "Tailored Resume",
        targetRole: profile?.title ?? "",
        profile,
        aboutRows,
        skillCategories,
        projects,
        experience,
        education,
        defaultEmail,
      });

  return {
    schema_version: "1.0",
    _instructions:
      "You can tailor this resume JSON for a target job description. Edit resume_meta and sections[]. Set is_visible to true/false to show or hide sections, links, or individual items. Use markdown links like [Label](https://example.com) and **bold** inside text/bullets. Keep section_type as one of: summary, skills, projects, experience, achievements, education, custom. Re-import the modified JSON in Admin -> Resumes -> Import JSON.",
    exported_at: new Date().toISOString(),
    resume_meta: {
      name: baseResume.name,
      target_role: baseResume.target_role ?? "",
      full_name: baseResume.full_name,
      title: baseResume.title ?? "",
      subtitle: baseResume.subtitle ?? "",
      email: baseResume.email ?? "",
      phone: baseResume.phone ?? "",
      location: baseResume.location ?? "",
      links: baseResume.links.map((l) => ({
        label: l.label,
        url: l.url,
        is_visible: l.is_visible,
      })),
      summary: baseResume.summary ?? "",
      summary_visible: baseResume.summary_visible,
    },
    sections: baseResume.sections.map((s) => ({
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
    portfolio_snapshot: {
      profile: profile
        ? {
            name: profile.name,
            title: profile.title,
            bio: profile.bio,
            image_url: profile.image_url,
          }
        : null,
      about: aboutRows.map((a) => stripHtmlToMarkdownLinks(a.description)),
      skills: skillCategories.map((c) => ({
        category: c.name,
        description: c.description,
        is_visible: c.is_visible,
        skills: c.skills.map((sk) => ({
          name: sk.name,
          proficiency: sk.proficiency,
          description: sk.description,
          url: sk.url,
          is_visible: sk.is_visible,
        })),
      })),
      projects: projects.map((p) => ({
        id: p.id,
        title: p.title,
        subheading: p.subheading,
        description: stripHtmlToMarkdownLinks(p.description),
        tech_stack: p.tech_stack,
        category: p.category,
        live_url: p.live_url,
        github_url: p.github_url,
        project_year: p.project_year,
        is_visible: p.is_visible,
      })),
      experience: experience.map((e) => ({
        id: e.id,
        role: e.role,
        company: e.company,
        description: stripHtmlToMarkdownLinks(e.description),
        start_year: e.start_year,
        end_year: e.end_year,
        tech_stack: e.tech_stack,
        is_visible: e.is_visible,
      })),
      education: education.map((ed) => ({
        id: ed.id,
        title: ed.title,
        institute: ed.institute,
        field: ed.field,
        score: ed.score,
        start_year: ed.start_year,
        end_year: ed.end_year,
        tech_stack: ed.tech_stack,
        is_visible: ed.is_visible,
      })),
    },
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
  } else if (root.portfolio_snapshot && typeof root.portfolio_snapshot === "object") {
    // Fallback: build resume from portfolio_snapshot if sections were removed
    const snap = root.portfolio_snapshot as Record<string, unknown>;
    let order = 0;

    sections.push({
      id: uid("sec"),
      resume_id: resumeId,
      section_type: "summary",
      title: "SUMMARY",
      sort_order: order++,
      is_visible: true,
      created_at: now,
      items: [],
    });

    if (Array.isArray(snap.skills)) {
      const secId = uid("sec");
      sections.push({
        id: secId,
        resume_id: resumeId,
        section_type: "skills",
        title: "SKILLS",
        sort_order: order++,
        is_visible: true,
        created_at: now,
        items: snap.skills
          .filter((c): c is Record<string, unknown> => !!c && typeof c === "object")
          .map((c, idx) => ({
            id: uid("item"),
            resume_id: resumeId,
            section_id: secId,
            source_type: "skill_category",
            source_id: null,
            title: asString(c.category ?? c.name),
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
            tags: Array.isArray(c.skills)
              ? c.skills.map((sk) =>
                  typeof sk === "string"
                    ? sk
                    : asString((sk as Record<string, unknown>)?.name),
                ).filter(Boolean)
              : [],
            sort_order: idx,
            is_visible: c.is_visible !== false,
            created_at: now,
          })),
      });
    }

    if (Array.isArray(snap.projects)) {
      const secId = uid("sec");
      sections.push({
        id: secId,
        resume_id: resumeId,
        section_type: "projects",
        title: "PROJECTS",
        sort_order: order++,
        is_visible: true,
        created_at: now,
        items: snap.projects
          .filter((p): p is Record<string, unknown> => !!p && typeof p === "object")
          .map((p, idx) => ({
            id: uid("item"),
            resume_id: resumeId,
            section_id: secId,
            source_type: "project",
            source_id: null,
            title: asString(p.title),
            subtitle: asNullableString(p.subheading),
            meta_left: null,
            date_label: asNullableString(p.project_year),
            location: null,
            url: asNullableString(p.live_url ?? p.github_url),
            url_label: p.live_url ? "Live" : p.github_url ? "Github" : null,
            secondary_url: p.live_url && p.github_url ? asNullableString(p.github_url) : null,
            secondary_url_label: p.live_url && p.github_url ? "Github" : null,
            body: null,
            bullets: asString(p.description)
              .split(/\r?\n/)
              .map((l) => l.replace(/^[-•*]\s*/, "").trim())
              .filter(Boolean)
              .map((text) => ({ id: uid("b"), text, sub_bullets: [] })),
            tags: asStringArray(p.tech_stack),
            sort_order: idx,
            is_visible: p.is_visible !== false,
            created_at: now,
          })),
      });
    }

    if (Array.isArray(snap.experience)) {
      const secId = uid("sec");
      sections.push({
        id: secId,
        resume_id: resumeId,
        section_type: "experience",
        title: "PROFESSIONAL EXPERIENCE",
        sort_order: order++,
        is_visible: true,
        created_at: now,
        items: snap.experience
          .filter((e): e is Record<string, unknown> => !!e && typeof e === "object")
          .map((e, idx) => ({
            id: uid("item"),
            resume_id: resumeId,
            section_id: secId,
            source_type: "experience",
            source_id: null,
            title: asString(e.role),
            subtitle: asNullableString(e.company),
            meta_left: null,
            date_label: [asString(e.start_year), asString(e.end_year)]
              .filter(Boolean)
              .join(" – "),
            location: null,
            url: null,
            url_label: null,
            secondary_url: null,
            secondary_url_label: null,
            body: null,
            bullets: asString(e.description)
              .split(/\r?\n/)
              .map((l) => l.replace(/^[-•*]\s*/, "").trim())
              .filter(Boolean)
              .map((text) => ({ id: uid("b"), text, sub_bullets: [] })),
            tags: asStringArray(e.tech_stack),
            sort_order: idx,
            is_visible: e.is_visible !== false,
            created_at: now,
          })),
      });
    }

    if (Array.isArray(snap.education)) {
      const secId = uid("sec");
      sections.push({
        id: secId,
        resume_id: resumeId,
        section_type: "education",
        title: "EDUCATION",
        sort_order: order++,
        is_visible: true,
        created_at: now,
        items: snap.education
          .filter((ed): ed is Record<string, unknown> => !!ed && typeof ed === "object")
          .map((ed, idx) => ({
            id: uid("item"),
            resume_id: resumeId,
            section_id: secId,
            source_type: "education",
            source_id: null,
            title: asString(ed.institute),
            subtitle: [asString(ed.title), asString(ed.field)]
              .filter(Boolean)
              .join(" – "),
            meta_left: asNullableString(ed.score),
            date_label: [asString(ed.start_year), asString(ed.end_year)]
              .filter(Boolean)
              .join(" – "),
            location: null,
            url: null,
            url_label: null,
            secondary_url: null,
            secondary_url_label: null,
            body: null,
            bullets: [],
            tags: asStringArray(ed.tech_stack),
            sort_order: idx,
            is_visible: ed.is_visible !== false,
            created_at: now,
          })),
      });
    }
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
