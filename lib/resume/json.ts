import type {
  ResumeBullet,
  ResumeFull,
  ResumeItemRow,
  ResumeLink,
  ResumeSectionType,
  ResumeSectionWithItems,
} from "@/lib/types/portfolio";

export type ResumeJSONBullet = {
  text: string;
  sub_bullets?: string[];
};

export type ResumeJSONItem = {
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
  bullets?: ResumeJSONBullet[];
  tags?: string[];
  is_visible?: boolean;
};

export type ResumeJSONSection = {
  section_type: ResumeSectionType;
  title: string;
  is_visible?: boolean;
  items?: ResumeJSONItem[];
};

export type ResumeExportPayload = {
  schema_version: "1.0";
  _instructions: string;
  resume_meta: {
    name: string;
    target_role?: string;
    full_name: string;
    title?: string;
    subtitle?: string;
    email?: string;
    phone?: string;
    location?: string;
    links?: { label: string; url: string; is_visible?: boolean }[];
    summary?: string;
    summary_visible?: boolean;
  };
  sections: ResumeJSONSection[];
};

export function uid(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function nonEmpty(value?: string | null): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * Exports ONLY the currently open resume into clean, minimal JSON
 * (omitting empty fields, empty arrays, and default true visibility flags).
 */
export function buildCurrentResumeExportJSON(
  resume: ResumeFull,
): ResumeExportPayload {
  const resumeMeta: ResumeExportPayload["resume_meta"] = {
    name: resume.name,
    full_name: resume.full_name,
  };

  const targetRole = nonEmpty(resume.target_role);
  if (targetRole) resumeMeta.target_role = targetRole;
  const title = nonEmpty(resume.title);
  if (title) resumeMeta.title = title;
  const subtitle = nonEmpty(resume.subtitle);
  if (subtitle) resumeMeta.subtitle = subtitle;
  const email = nonEmpty(resume.email);
  if (email) resumeMeta.email = email;
  const phone = nonEmpty(resume.phone);
  if (phone) resumeMeta.phone = phone;
  const location = nonEmpty(resume.location);
  if (location) resumeMeta.location = location;

  const links = resume.links
    .filter((l) => nonEmpty(l.label) || nonEmpty(l.url))
    .map((l) => {
      const entry: { label: string; url: string; is_visible?: boolean } = {
        label: l.label,
        url: l.url,
      };
      if (!l.is_visible) entry.is_visible = false;
      return entry;
    });
  if (links.length > 0) resumeMeta.links = links;

  const summary = nonEmpty(resume.summary);
  if (summary) resumeMeta.summary = summary;
  if (!resume.summary_visible) resumeMeta.summary_visible = false;

  const sections: ResumeJSONSection[] = resume.sections.map((s) => {
    const sec: ResumeJSONSection = {
      section_type: s.section_type,
      title: s.title,
    };
    if (!s.is_visible) sec.is_visible = false;

    const items: ResumeJSONItem[] = s.items.map((item) => {
      const cleanItem: ResumeJSONItem = {
        title: item.title,
      };
      const itemSubtitle = nonEmpty(item.subtitle);
      if (itemSubtitle) cleanItem.subtitle = itemSubtitle;
      const metaLeft = nonEmpty(item.meta_left);
      if (metaLeft) cleanItem.meta_left = metaLeft;
      const dateLabel = nonEmpty(item.date_label);
      if (dateLabel) cleanItem.date_label = dateLabel;
      const itemLocation = nonEmpty(item.location);
      if (itemLocation) cleanItem.location = itemLocation;
      const url = nonEmpty(item.url);
      if (url) cleanItem.url = url;
      const urlLabel = nonEmpty(item.url_label);
      if (url && urlLabel) cleanItem.url_label = urlLabel;
      const secondaryUrl = nonEmpty(item.secondary_url);
      if (secondaryUrl) cleanItem.secondary_url = secondaryUrl;
      const secondaryUrlLabel = nonEmpty(item.secondary_url_label);
      if (secondaryUrl && secondaryUrlLabel) {
        cleanItem.secondary_url_label = secondaryUrlLabel;
      }
      const body = nonEmpty(item.body);
      if (body) cleanItem.body = body;

      const bullets: ResumeJSONBullet[] = item.bullets
        .filter((b) => nonEmpty(b.text) || (b.sub_bullets && b.sub_bullets.length > 0))
        .map((b) => {
          const cleanBullet: ResumeJSONBullet = { text: b.text };
          const subs = (b.sub_bullets ?? []).map((x) => x.trim()).filter(Boolean);
          if (subs.length > 0) cleanBullet.sub_bullets = subs;
          return cleanBullet;
        });
      if (bullets.length > 0) cleanItem.bullets = bullets;

      const tags = item.tags.map((t) => t.trim()).filter(Boolean);
      if (tags.length > 0) cleanItem.tags = tags;

      if (!item.is_visible) cleanItem.is_visible = false;
      return cleanItem;
    });

    if (items.length > 0) {
      sec.items = items;
    }
    return sec;
  });

  return {
    schema_version: "1.0",
    _instructions:
      "Edit, add, remove, or reorder fields inside resume_meta and sections[]. Empty fields are omitted; omitted is_visible defaults to true (set is_visible: false to hide). Use [Label](https://example.com) for links and **bold** for emphasis. Valid section_type: summary, skills, projects, experience, achievements, education, custom. Re-import via Admin -> Resumes -> Import JSON.",
    resume_meta: resumeMeta,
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
