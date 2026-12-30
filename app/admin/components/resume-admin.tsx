"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileJson,
  Link2,
  Plus,
  Printer,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  DangerButton,
  Field,
  GhostButton,
  PrimaryButton,
  Select,
  TextArea,
  TextInput,
} from "@/app/components/forms/fields";
import { TagInput } from "@/app/components/forms/tag-input";
import {
  buildCurrentResumeExportJSON,
  parseImportedResumeJSON,
  uid,
} from "@/lib/resume/json";
import { stripHtmlToMarkdownLinks } from "@/lib/resume/links";
import type {
  EducationRow,
  ExperienceRow,
  ProjectRow,
  ResumeFull,
  ResumeItemRow,
  ResumeSectionType,
  ResumeSectionWithItems,
  SkillCategoryWithSkills,
} from "@/lib/types/portfolio";
import { RESUME_SECTION_TYPES } from "@/lib/types/portfolio";
import { ResumePreview } from "./resume-preview";

type ResumeAdminProps = {
  supabase: SupabaseClient;
  resumes: ResumeFull[];
  skillCategories: SkillCategoryWithSkills[];
  projects: ProjectRow[];
  experience: ExperienceRow[];
  education: EducationRow[];
  busy: boolean;
  setBusy: (v: boolean) => void;
  setBanner: (b: { kind: "success" | "error"; text: string } | null) => void;
  reloadResumes: () => Promise<ResumeFull[]>;
};

function cloneResume(r: ResumeFull): ResumeFull {
  return {
    ...r,
    links: r.links.map((l) => ({ ...l })),
    sections: r.sections.map((s) => ({
      ...s,
      items: s.items.map((it) => ({
        ...it,
        tags: [...it.tags],
        bullets: it.bullets.map((b) => ({
          ...b,
          sub_bullets: b.sub_bullets ? [...b.sub_bullets] : [],
        })),
      })),
    })),
  };
}

function defaultEmptyItem(
  resumeId: string,
  sectionId: string,
  sectionType: ResumeSectionType,
  sortOrder: number,
): ResumeItemRow {
  return {
    id: uid("item"),
    resume_id: resumeId,
    section_id: sectionId,
    source_type: "custom",
    source_id: null,
    title: "",
    subtitle: null,
    meta_left: null,
    date_label: null,
    location: null,
    url: null,
    url_label: sectionType === "projects" ? "Live" : null,
    secondary_url: null,
    secondary_url_label: sectionType === "projects" ? "Github" : null,
    body: null,
    bullets: [],
    tags: [],
    sort_order: sortOrder,
    is_visible: true,
    created_at: new Date().toISOString(),
  };
}

function moveInArray<T>(arr: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= arr.length) return arr;
  const copy = [...arr];
  const [moved] = copy.splice(index, 1);
  copy.splice(target, 0, moved);
  return copy;
}

export function ResumeAdmin({
  supabase,
  resumes,
  skillCategories,
  projects,
  experience,
  education,
  busy,
  setBusy,
  setBanner,
  reloadResumes,
}: ResumeAdminProps) {
  const [selectedId, setSelectedId] = useState<string | null>(
    resumes[0]?.id ?? null,
  );
  const [draft, setDraft] = useState<ResumeFull | null>(
    resumes[0] ? cloneResume(resumes[0]) : null,
  );
  const [isNewDraft, setIsNewDraft] = useState(false);
  const [dirty, setDirty] = useState(false);
  // Only two modes: "editor" (side-by-side editor + live preview) and "preview" (full preview)
  const [viewMode, setViewMode] = useState<"editor" | "preview">("editor");
  const [expandedCard, setExpandedCard] = useState<string | null>("__resume_info__");
  const [newSectionType, setNewSectionType] =
    useState<ResumeSectionType>("custom");
  const [newSectionTitle, setNewSectionTitle] = useState("");

  // Export / Import JSON modals
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportJsonText, setExportJsonText] = useState("");
  const [copiedJson, setCopiedJson] = useState(false);

  const [showImportModal, setShowImportModal] = useState(false);
  const [importJsonText, setImportJsonText] = useState("");
  const [importMode, setImportMode] = useState<"new" | "update">("update");
  const [importError, setImportError] = useState<string | null>(null);

  // Inline link inserter modal
  const [linkModalTarget, setLinkModalTarget] = useState<{
    apply: (markdownLink: string) => void;
  } | null>(null);
  const [linkLabel, setLinkLabel] = useState("");
  const [linkUrl, setLinkUrl] = useState("https://");
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isNewDraft || dirty) return;
    if (!selectedId && resumes.length > 0) {
      setSelectedId(resumes[0].id);
      setDraft(cloneResume(resumes[0]));
    } else if (selectedId) {
      const match = resumes.find((r) => r.id === selectedId);
      if (match) {
        setDraft(cloneResume(match));
      } else if (resumes.length > 0) {
        setSelectedId(resumes[0].id);
        setDraft(cloneResume(resumes[0]));
      } else {
        setSelectedId(null);
        setDraft(null);
      }
    }
  }, [resumes, selectedId, isNewDraft, dirty]);

  const updateDraft = (updater: (prev: ResumeFull) => ResumeFull) => {
    setDraft((prev) => (prev ? updater(prev) : prev));
    setDirty(true);
  };

  const handleSelectResume = (id: string) => {
    if (
      dirty &&
      !window.confirm("You have unsaved changes. Discard them and switch?")
    ) {
      return;
    }
    const found = resumes.find((r) => r.id === id);
    if (!found) return;
    setSelectedId(id);
    setDraft(cloneResume(found));
    setExpandedCard("__resume_info__");
    setIsNewDraft(false);
    setDirty(false);
  };

  const handleDuplicate = () => {
    if (!draft) return;
    const newId = uid("resume");
    const now = new Date().toISOString();
    const copy: ResumeFull = {
      ...cloneResume(draft),
      id: newId,
      name: `${draft.name} (Copy)`,
      created_at: now,
      updated_at: now,
      sections: draft.sections.map((s) => {
        const newSecId = uid("sec");
        return {
          ...s,
          id: newSecId,
          resume_id: newId,
          items: s.items.map((it) => ({
            ...it,
            id: uid("item"),
            resume_id: newId,
            section_id: newSecId,
          })),
        };
      }),
    };
    setDraft(copy);
    setSelectedId(newId);
    setExpandedCard("__resume_info__");
    setIsNewDraft(true);
    setDirty(true);
    setBanner({
      kind: "success",
      text: "Duplicated resume into a new draft. Click Save Changes to persist.",
    });
  };

  const handleSave = async () => {
    if (!draft) return;
    if (!draft.name.trim()) {
      setBanner({ kind: "error", text: "Resume name is required." });
      return;
    }
    if (!draft.full_name.trim()) {
      setBanner({ kind: "error", text: "Full Name is required." });
      return;
    }

    setBusy(true);
    setBanner(null);

    try {
      const resumePayload = {
        name: draft.name.trim(),
        target_role: draft.target_role?.trim() || null,
        full_name: draft.full_name.trim(),
        title: draft.title?.trim() || null,
        subtitle: draft.subtitle?.trim() || null,
        email: draft.email?.trim() || null,
        phone: draft.phone?.trim() || null,
        location: draft.location?.trim() || null,
        links: draft.links,
        summary: draft.summary?.trim() || null,
        summary_visible: draft.summary_visible,
      };

      let savedResumeId = draft.id;

      if (isNewDraft) {
        const { data, error } = await supabase
          .from("resumes")
          .insert(resumePayload)
          .select("id")
          .single();
        if (error) throw error;
        savedResumeId = data.id;
      } else {
        const { error } = await supabase
          .from("resumes")
          .update(resumePayload)
          .eq("id", savedResumeId);
        if (error) throw error;
        const { error: delErr } = await supabase
          .from("resume_sections")
          .delete()
          .eq("resume_id", savedResumeId);
        if (delErr) throw delErr;
      }

      if (draft.sections.length > 0) {
        const sectionRows = draft.sections.map((s, idx) => ({
          id: uid("sec"),
          resume_id: savedResumeId,
          section_type: s.section_type,
          title: s.title.trim() || s.section_type.toUpperCase(),
          sort_order: idx,
          is_visible: s.is_visible,
        }));

        const { error: secErr } = await supabase
          .from("resume_sections")
          .insert(sectionRows);
        if (secErr) throw secErr;

        const itemRows: Record<string, unknown>[] = [];
        draft.sections.forEach((sec, sIdx) => {
          const newSecId = sectionRows[sIdx].id;
          sec.items.forEach((it, iIdx) => {
            itemRows.push({
              resume_id: savedResumeId,
              section_id: newSecId,
              source_type: it.source_type ?? "custom",
              source_id: it.source_id ?? null,
              title: it.title.trim(),
              subtitle: it.subtitle?.trim() || null,
              meta_left: it.meta_left?.trim() || null,
              date_label: it.date_label?.trim() || null,
              location: it.location?.trim() || null,
              url: it.url?.trim() || null,
              url_label: it.url_label?.trim() || null,
              secondary_url: it.secondary_url?.trim() || null,
              secondary_url_label: it.secondary_url_label?.trim() || null,
              body: it.body?.trim() || null,
              bullets: it.bullets.filter(
                (b) => b.text.trim() || (b.sub_bullets && b.sub_bullets.length > 0),
              ),
              tags: it.tags,
              sort_order: iIdx,
              is_visible: it.is_visible,
            });
          });
        });

        if (itemRows.length > 0) {
          const { error: itemErr } = await supabase
            .from("resume_items")
            .insert(itemRows);
          if (itemErr) throw itemErr;
        }
      }

      const fresh = await reloadResumes();
      const reloaded = fresh.find((r) => r.id === savedResumeId);
      setSelectedId(savedResumeId);
      if (reloaded) {
        setDraft(cloneResume(reloaded));
      }
      setIsNewDraft(false);
      setDirty(false);
      setBanner({ kind: "success", text: "Resume saved to Supabase." });
    } catch (err) {
      setBanner({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to save resume.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteResume = async () => {
    if (!draft) return;
    if (!window.confirm(`Delete resume version "${draft.name}"?`)) return;
    if (isNewDraft) {
      setDirty(false);
      setIsNewDraft(false);
      setSelectedId(resumes[0]?.id ?? null);
      setDraft(resumes[0] ? cloneResume(resumes[0]) : null);
      return;
    }
    setBusy(true);
    setBanner(null);
    const { error } = await supabase.from("resumes").delete().eq("id", draft.id);
    if (error) {
      setBanner({ kind: "error", text: error.message });
    } else {
      const fresh = await reloadResumes();
      setSelectedId(fresh[0]?.id ?? null);
      setDraft(fresh[0] ? cloneResume(fresh[0]) : null);
      setDirty(false);
      setBanner({ kind: "success", text: "Resume deleted." });
    }
    setBusy(false);
  };

  // Export ONLY the currently open resume and auto-copy to clipboard
  const handleExportCurrentResume = async () => {
    if (!draft) return;
    const payload = buildCurrentResumeExportJSON(draft);
    const json = JSON.stringify(payload, null, 2);
    setExportJsonText(json);
    setShowExportModal(true);
    try {
      await navigator.clipboard.writeText(json);
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2500);
      setBanner({
        kind: "success",
        text: `"${draft.name}" JSON copied to clipboard.`,
      });
    } catch {
      setCopiedJson(false);
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(exportJsonText);
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      setBanner({ kind: "error", text: "Could not copy to clipboard." });
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([exportJsonText], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = (draft?.name || "resume")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    a.href = url;
    a.download = `${slug || "resume"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleApplyImport = () => {
    setImportError(null);
    const targetId =
      importMode === "update" && draft && !isNewDraft ? draft.id : undefined;
    const result = parseImportedResumeJSON(importJsonText, targetId);
    if (result.error || !result.draft) {
      setImportError(result.error ?? "Failed to parse JSON.");
      return;
    }

    if (importMode === "update" && draft && !isNewDraft) {
      setDraft({ ...result.draft, id: draft.id });
      setSelectedId(draft.id);
      setIsNewDraft(false);
    } else {
      setDraft(result.draft);
      setSelectedId(result.draft.id);
      setIsNewDraft(true);
    }
    setExpandedCard("__resume_info__");
    setDirty(true);
    setViewMode("editor");
    setShowImportModal(false);
    setImportJsonText("");
    setBanner({
      kind: "success",
      text:
        importMode === "update"
          ? "Resume updated from JSON. Review in Editor & Preview, then click Save Changes."
          : "Imported JSON as a new resume draft. Review fields and click Save Changes.",
    });
  };

  const handlePrintPdf = () => {
    const sheetEl = previewRef.current?.querySelector<HTMLElement>(
      '[data-resume-sheet="true"]',
    );
    const pdfTitle =
      draft?.full_name || draft?.name
        ? `${draft.full_name || "Resume"} - ${draft.target_role || draft.name}`
        : document.title;

    if (!sheetEl) {
      const prevTitle = document.title;
      document.title = pdfTitle;
      window.print();
      setTimeout(() => {
        document.title = prevTitle;
      }, 500);
      return;
    }

    const headStyles = Array.from(
      document.querySelectorAll('link[rel="stylesheet"], style'),
    )
      .map((el) => el.outerHTML)
      .join("\n");

    const safeTitle = pdfTitle
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

    document
      .querySelectorAll('iframe[data-resume-print-frame="true"]')
      .forEach((el) => el.remove());

    const iframe = document.createElement("iframe");
    iframe.setAttribute("data-resume-print-frame", "true");
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.visibility = "hidden";
    document.body.appendChild(iframe);

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      setTimeout(() => {
        iframe.remove();
      }, 500);
    };

    const docHtml = `<!DOCTYPE html>
<html lang="en" style="color-scheme: light;">
  <head>
    <meta charset="utf-8" />
    <title>${safeTitle}</title>
    ${headStyles}
    <style>
      @page {
        size: A4;
        margin: 11mm 14mm;
      }
      html, body {
        background: #ffffff !important;
        background-color: #ffffff !important;
        color: #000000 !important;
        margin: 0 !important;
        padding: 0 !important;
        width: 100% !important;
        height: auto !important;
        min-height: 0 !important;
        overflow: visible !important;
        color-scheme: light !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      .resume-print-sheet {
        box-shadow: none !important;
        border: none !important;
        border-radius: 0 !important;
        margin: 0 !important;
        padding: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        min-height: 0 !important;
        height: auto !important;
        background: #ffffff !important;
        color: #000000 !important;
      }
      .resume-print-sheet a {
        color: #000000 !important;
      }
      .resume-break-inside-avoid {
        break-inside: avoid !important;
        page-break-inside: avoid !important;
      }
      .resume-heading-avoid-orphan {
        break-after: avoid !important;
        page-break-after: avoid !important;
      }
    </style>
  </head>
  <body class="bg-white text-black antialiased">
    ${sheetEl.outerHTML}
  </body>
</html>`;

    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!iframeDoc || !iframe.contentWindow) {
      iframe.remove();
      window.print();
      return;
    }

    iframeDoc.open();
    iframeDoc.write(docHtml);
    iframeDoc.close();

    const triggerPrint = () => {
      try {
        const win = iframe.contentWindow;
        if (!win) {
          cleanup();
          return;
        }
        const prevDocTitle = document.title;
        document.title = pdfTitle;
        win.addEventListener("afterprint", () => {
          document.title = prevDocTitle;
          cleanup();
        });
        win.focus();
        win.print();
        setTimeout(() => {
          document.title = prevDocTitle;
          cleanup();
        }, 60000);
      } catch {
        iframe.remove();
        window.print();
      }
    };

    const waitAndPrint = () => {
      const fontsReady =
        (iframeDoc as Document & { fonts?: { ready: Promise<unknown> } }).fonts
          ?.ready ?? Promise.resolve();
      Promise.race([
        fontsReady,
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]).then(() => {
        setTimeout(triggerPrint, 120);
      });
    };

    if (iframeDoc.readyState === "complete") {
      waitAndPrint();
    } else {
      iframe.onload = waitAndPrint;
    }

    setBanner({
      kind: "success",
      text: "Opening PDF print preview — keep Margins on 'Default' and uncheck 'Headers and footers' for exact spacing.",
    });
  };

  const importPortfolioItemIntoSection = (
    section: ResumeSectionWithItems,
    sourceId: string,
  ) => {
    if (!draft || !sourceId) return;
    const now = new Date().toISOString();
    let newItem: ResumeItemRow | null = null;

    if (section.section_type === "projects") {
      const p = projects.find((x) => x.id === sourceId);
      if (!p) return;
      newItem = {
        id: uid("item"),
        resume_id: draft.id,
        section_id: section.id,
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
        bullets: stripHtmlToMarkdownLinks(p.description)
          .split(/\r?\n/)
          .map((l) => l.replace(/^[-•*]\s*/, "").trim())
          .filter(Boolean)
          .map((text) => ({ id: uid("b"), text, sub_bullets: [] })),
        tags: [...p.tech_stack],
        sort_order: section.items.length,
        is_visible: true,
        created_at: now,
      };
    } else if (section.section_type === "experience") {
      const e = experience.find((x) => x.id === sourceId);
      if (!e) return;
      newItem = {
        id: uid("item"),
        resume_id: draft.id,
        section_id: section.id,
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
        bullets: stripHtmlToMarkdownLinks(e.description)
          .split(/\r?\n/)
          .map((l) => l.replace(/^[-•*]\s*/, "").trim())
          .filter(Boolean)
          .map((text) => ({ id: uid("b"), text, sub_bullets: [] })),
        tags: [...e.tech_stack],
        sort_order: section.items.length,
        is_visible: true,
        created_at: now,
      };
    } else if (section.section_type === "education") {
      const ed = education.find((x) => x.id === sourceId);
      if (!ed) return;
      newItem = {
        id: uid("item"),
        resume_id: draft.id,
        section_id: section.id,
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
        sort_order: section.items.length,
        is_visible: true,
        created_at: now,
      };
    } else if (section.section_type === "skills") {
      const cat = skillCategories.find((x) => x.id === sourceId);
      if (!cat) return;
      newItem = {
        id: uid("item"),
        resume_id: draft.id,
        section_id: section.id,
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
        tags: cat.skills.map((sk) => sk.name),
        sort_order: section.items.length,
        is_visible: true,
        created_at: now,
      };
    }

    if (!newItem) return;
    const itemToAdd = newItem;
    updateDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id === section.id ? { ...s, items: [...s.items, itemToAdd] } : s,
      ),
    }));
  };

  const updateSection = (
    sectionId: string,
    updater: (sec: ResumeSectionWithItems) => ResumeSectionWithItems,
  ) => {
    updateDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === sectionId ? updater(s) : s)),
    }));
  };

  const updateItem = (
    sectionId: string,
    itemId: string,
    updater: (item: ResumeItemRow) => ResumeItemRow,
  ) => {
    updateSection(sectionId, (sec) => ({
      ...sec,
      items: sec.items.map((it) => (it.id === itemId ? updater(it) : it)),
    }));
  };

  const openLinkInserter = (apply: (markdownLink: string) => void) => {
    setLinkLabel("");
    setLinkUrl("https://");
    setLinkModalTarget({ apply });
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar (hidden when printing PDF) */}
      <div className="print:hidden space-y-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/50">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="min-w-[210px]">
              <Select
                value={draft?.id ?? ""}
                onChange={(e) => handleSelectResume(e.target.value)}
                disabled={resumes.length === 0 && !isNewDraft}
              >
                {isNewDraft && draft ? (
                  <option value={draft.id}>[New Draft] {draft.name}</option>
                ) : null}
                {resumes.length === 0 && !isNewDraft ? (
                  <option value="">No resumes saved yet</option>
                ) : (
                  resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                      {r.target_role ? ` (${r.target_role})` : ""}
                    </option>
                  ))
                )}
              </Select>
            </div>
            {draft && (
              <GhostButton
                type="button"
                onClick={handleDuplicate}
                className="gap-1.5 text-xs"
              >
                <Copy size={14} /> Duplicate
              </GhostButton>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {draft && (
              <GhostButton
                type="button"
                onClick={() => void handleExportCurrentResume()}
                className="gap-1.5 text-xs"
              >
                <FileJson size={14} /> Export JSON
              </GhostButton>
            )}
            <GhostButton
              type="button"
              onClick={() => {
                setImportError(null);
                setImportMode(draft && !isNewDraft ? "update" : "new");
                setShowImportModal(true);
              }}
              className="gap-1.5 text-xs"
            >
              <Upload size={14} /> Import JSON
            </GhostButton>
            {draft && (
              <>
                <GhostButton
                  type="button"
                  onClick={handlePrintPdf}
                  className="gap-1.5 text-xs"
                >
                  <Printer size={14} /> Download PDF
                </GhostButton>
                <PrimaryButton
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSave()}
                  className="gap-1.5 text-xs"
                >
                  <Save size={14} /> {dirty ? "Save Changes*" : "Saved"}
                </PrimaryButton>
              </>
            )}
          </div>
        </div>

        {/* View mode toggle: ONLY Editor (split editor+preview) and Preview */}
        {draft && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 pt-3 dark:border-neutral-800">
            <div className="flex items-center gap-1 rounded-lg bg-neutral-100 p-1 dark:bg-neutral-800">
              {(["editor", "preview"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setViewMode(m)}
                  className={`rounded-md px-3.5 py-1 text-xs font-semibold capitalize transition-colors ${
                    viewMode === m
                      ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-950 dark:text-neutral-50"
                      : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-neutral-500">
                {dirty
                  ? "Unsaved edits"
                  : isNewDraft
                    ? "New draft"
                    : "Synced with Supabase"}
              </span>
              <DangerButton
                type="button"
                disabled={busy}
                onClick={() => void handleDeleteResume()}
                className="gap-1"
              >
                <Trash2 size={13} /> Delete
              </DangerButton>
            </div>
          </div>
        )}
      </div>

      {/* Empty state */}
      {!draft ? (
        <div className="print:hidden rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-12 text-center dark:border-neutral-700 dark:bg-neutral-900/40">
          <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-50">
            No resume versions yet
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-neutral-500 dark:text-neutral-400">
            Import a resume JSON or run the sample resume SQL in Supabase to start editing and exporting PDFs.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <PrimaryButton
              type="button"
              onClick={() => {
                setImportError(null);
                setImportMode("new");
                setShowImportModal(true);
              }}
              className="gap-2"
            >
              <Upload size={15} /> Import JSON
            </PrimaryButton>
          </div>
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 items-start gap-5 print:block ${
            viewMode === "editor"
              ? "xl:grid-cols-[minmax(0,1fr)_minmax(0,1.02fr)]"
              : ""
          }`}
        >
          {/* Left: Single Unified Sections & Entries Editor (independently scrollable on desktop) */}
          <div
            className={`print:hidden space-y-3 ${
              viewMode === "preview" ? "hidden" : "block"
            } xl:max-h-[calc(100vh-11rem)] xl:overflow-y-auto xl:pr-1`}
          >
            {/* Top Accordion Card: Resume Info (Name, Contact, Links — NO duplicate Summary) */}
            <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900/50">
              <button
                type="button"
                onClick={() =>
                  setExpandedCard(
                    expandedCard === "__resume_info__" ? null : "__resume_info__",
                  )
                }
                className="flex w-full items-center justify-between gap-2 p-4 text-left"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-sm font-bold text-neutral-900 dark:text-neutral-50">
                    RESUME INFO
                  </span>
                  <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium uppercase text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400">
                    header & links
                  </span>
                </div>
                <span className="text-xs text-neutral-500">
                  {expandedCard === "__resume_info__" ? "Hide" : "Edit"}
                </span>
              </button>

              {expandedCard === "__resume_info__" && (
                <div className="space-y-4 border-t border-neutral-200 p-4 dark:border-neutral-800">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field label="Resume Version Name">
                      <TextInput
                        value={draft.name}
                        onChange={(e) =>
                          updateDraft((p) => ({ ...p, name: e.target.value }))
                        }
                        placeholder="e.g. Full Stack Developer"
                      />
                    </Field>
                    <Field label="Target Job Role">
                      <TextInput
                        value={draft.target_role ?? ""}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            target_role: e.target.value,
                          }))
                        }
                        placeholder="e.g. WordPress Developer"
                      />
                    </Field>
                  </div>

                  <Field label="Full Name (Header)">
                    <TextInput
                      value={draft.full_name}
                      onChange={(e) =>
                        updateDraft((p) => ({ ...p, full_name: e.target.value }))
                      }
                      placeholder="SHUBHAM CHOUDHARY"
                    />
                  </Field>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field label="Professional Title (optional)">
                      <TextInput
                        value={draft.title ?? ""}
                        onChange={(e) =>
                          updateDraft((p) => ({ ...p, title: e.target.value }))
                        }
                      />
                    </Field>
                    <Field label="Subtitle (optional)">
                      <TextInput
                        value={draft.subtitle ?? ""}
                        onChange={(e) =>
                          updateDraft((p) => ({ ...p, subtitle: e.target.value }))
                        }
                      />
                    </Field>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <Field label="Email">
                      <TextInput
                        value={draft.email ?? ""}
                        onChange={(e) =>
                          updateDraft((p) => ({ ...p, email: e.target.value }))
                        }
                      />
                    </Field>
                    <Field label="Phone">
                      <TextInput
                        value={draft.phone ?? ""}
                        onChange={(e) =>
                          updateDraft((p) => ({ ...p, phone: e.target.value }))
                        }
                      />
                    </Field>
                    <Field label="Location">
                      <TextInput
                        value={draft.location ?? ""}
                        onChange={(e) =>
                          updateDraft((p) => ({ ...p, location: e.target.value }))
                        }
                      />
                    </Field>
                  </div>

                  {/* Header / Social Links */}
                  <div className="space-y-2 border-t border-neutral-200 pt-3 dark:border-neutral-800">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                        Social & Header Links
                      </span>
                      <GhostButton
                        type="button"
                        className="gap-1 px-2.5 py-1 text-xs"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            links: [
                              ...p.links,
                              {
                                id: uid("lnk"),
                                label: "",
                                url: "https://",
                                is_visible: true,
                              },
                            ],
                          }))
                        }
                      >
                        <Plus size={12} /> Add Link
                      </GhostButton>
                    </div>
                    <div className="space-y-2">
                      {draft.links.map((lnk, idx) => (
                        <div
                          key={lnk.id}
                          className="flex flex-col gap-2 rounded-lg border border-neutral-200 p-2 dark:border-neutral-800 sm:flex-row sm:items-center"
                        >
                          <TextInput
                            value={lnk.label}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                links: p.links.map((x) =>
                                  x.id === lnk.id
                                    ? { ...x, label: e.target.value }
                                    : x,
                                ),
                              }))
                            }
                            placeholder="Label (e.g. GitHub)"
                            className="sm:w-32"
                          />
                          <TextInput
                            value={lnk.url}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                links: p.links.map((x) =>
                                  x.id === lnk.id
                                    ? { ...x, url: e.target.value }
                                    : x,
                                ),
                              }))
                            }
                            placeholder="https://..."
                            className="flex-1"
                          />
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((p) => ({
                                  ...p,
                                  links: p.links.map((x) =>
                                    x.id === lnk.id
                                      ? { ...x, is_visible: !x.is_visible }
                                      : x,
                                  ),
                                }))
                              }
                              className="rounded border border-neutral-200 p-1.5 text-neutral-600 dark:border-neutral-700 dark:text-neutral-300"
                            >
                              {lnk.is_visible ? (
                                <Eye size={13} />
                              ) : (
                                <EyeOff size={13} />
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() =>
                                updateDraft((p) => ({
                                  ...p,
                                  links: moveInArray(p.links, idx, -1),
                                }))
                              }
                              className="rounded border border-neutral-200 p-1.5 text-neutral-600 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-300"
                            >
                              <ArrowUp size={12} />
                            </button>
                            <button
                              type="button"
                              disabled={idx === draft.links.length - 1}
                              onClick={() =>
                                updateDraft((p) => ({
                                  ...p,
                                  links: moveInArray(p.links, idx, 1),
                                }))
                              }
                              className="rounded border border-neutral-200 p-1.5 text-neutral-600 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-300"
                            >
                              <ArrowDown size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((p) => ({
                                  ...p,
                                  links: p.links.filter((x) => x.id !== lnk.id),
                                }))
                              }
                              className="rounded border border-red-200 p-1.5 text-red-600 dark:border-red-900/60 dark:text-red-400"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Dynamic Resume Sections (each section appears once) */}
            {draft.sections.map((section, sIdx) => {
              const isExpanded = expandedCard === section.id;
              const isSummary = section.section_type === "summary";
              const sectionVisible = isSummary
                ? section.is_visible && draft.summary_visible
                : section.is_visible;
              const canImportFromPortfolio =
                section.section_type === "projects" ||
                section.section_type === "experience" ||
                section.section_type === "education" ||
                section.section_type === "skills";

              return (
                <div
                  key={section.id}
                  className={`rounded-2xl border bg-white shadow-sm dark:bg-neutral-900/50 ${
                    sectionVisible
                      ? "border-neutral-200 dark:border-neutral-800"
                      : "border-dashed border-neutral-300 opacity-80 dark:border-neutral-700"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCard(isExpanded ? null : section.id)
                      }
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <span className="text-sm font-bold text-neutral-900 dark:text-neutral-50">
                        {section.title || section.section_type.toUpperCase()}
                      </span>
                      <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium uppercase text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400">
                        {section.section_type}
                      </span>
                      {!isSummary && (
                        <span className="text-[11px] text-neutral-500">
                          ({section.items.filter((i) => i.is_visible).length}/
                          {section.items.length} visible)
                        </span>
                      )}
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={sIdx === 0}
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            sections: moveInArray(p.sections, sIdx, -1),
                          }))
                        }
                        className="rounded border border-neutral-200 p-1.5 text-neutral-600 hover:bg-neutral-100 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-300"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        disabled={sIdx === draft.sections.length - 1}
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            sections: moveInArray(p.sections, sIdx, 1),
                          }))
                        }
                        className="rounded border border-neutral-200 p-1.5 text-neutral-600 hover:bg-neutral-100 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-300"
                      >
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (isSummary) {
                            updateDraft((p) => {
                              const nextVis = !(p.summary_visible && section.is_visible);
                              return {
                                ...p,
                                summary_visible: nextVis,
                                sections: p.sections.map((s) =>
                                  s.id === section.id
                                    ? { ...s, is_visible: nextVis }
                                    : s,
                                ),
                              };
                            });
                          } else {
                            updateSection(section.id, (sec) => ({
                              ...sec,
                              is_visible: !sec.is_visible,
                            }));
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded border border-neutral-200 px-2 py-1 text-[11px] font-medium text-neutral-700 dark:border-neutral-700 dark:text-neutral-200"
                      >
                        {sectionVisible ? <Eye size={12} /> : <EyeOff size={12} />}
                        {sectionVisible ? "Hide" : "Show"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            !window.confirm(
                              `Remove section "${section.title}" from this resume?`,
                            )
                          )
                            return;
                          updateDraft((p) => ({
                            ...p,
                            sections: p.sections.filter((s) => s.id !== section.id),
                          }));
                        }}
                        className="rounded border border-red-200 p-1.5 text-red-600 dark:border-red-900/60 dark:text-red-400"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="space-y-4 border-t border-neutral-200 p-4 dark:border-neutral-800">
                      <Field label="Section Heading">
                        <TextInput
                          value={section.title}
                          onChange={(e) =>
                            updateSection(section.id, (sec) => ({
                              ...sec,
                              title: e.target.value,
                            }))
                          }
                        />
                      </Field>

                      {isSummary ? (
                        <Field
                          label="Professional Summary (supports [Link](url) & **bold**)"
                          onAction={{
                            icon: Link2,
                            label: "Insert Link",
                            onClick: () =>
                              openLinkInserter((md) =>
                                updateDraft((p) => ({
                                  ...p,
                                  summary: `${p.summary ?? ""}${p.summary ? " " : ""}${md}`,
                                })),
                              ),
                          }}
                        >
                          <TextArea
                            rows={4}
                            value={draft.summary ?? ""}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                summary: e.target.value,
                              }))
                            }
                            placeholder="Dedicated web developer skilled in..."
                          />
                        </Field>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center gap-2">
                            <GhostButton
                              type="button"
                              className="gap-1.5 text-xs"
                              onClick={() => {
                                const newItem = defaultEmptyItem(
                                  draft.id,
                                  section.id,
                                  section.section_type,
                                  section.items.length,
                                );
                                updateSection(section.id, (sec) => ({
                                  ...sec,
                                  items: [...sec.items, newItem],
                                }));
                              }}
                            >
                              <Plus size={13} /> Add Entry
                            </GhostButton>

                            {canImportFromPortfolio && (
                              <select
                                defaultValue=""
                                onChange={(e) => {
                                  importPortfolioItemIntoSection(
                                    section,
                                    e.target.value,
                                  );
                                  e.target.value = "";
                                }}
                                className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs text-neutral-800 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200"
                              >
                                <option value="">+ Copy from portfolio...</option>
                                {section.section_type === "projects" &&
                                  projects.map((p) => (
                                    <option key={p.id} value={p.id}>
                                      {p.title}
                                    </option>
                                  ))}
                                {section.section_type === "experience" &&
                                  experience.map((e) => (
                                    <option key={e.id} value={e.id}>
                                      {e.role} @ {e.company}
                                    </option>
                                  ))}
                                {section.section_type === "education" &&
                                  education.map((ed) => (
                                    <option key={ed.id} value={ed.id}>
                                      {ed.institute} — {ed.title}
                                    </option>
                                  ))}
                                {section.section_type === "skills" &&
                                  skillCategories.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {c.name} ({c.skills.length} skills)
                                    </option>
                                  ))}
                              </select>
                            )}
                          </div>

                          <div className="space-y-3">
                            {section.items.map((item, iIdx) => (
                              <div
                                key={item.id}
                                className={`space-y-3 rounded-xl border p-3.5 ${
                                  item.is_visible
                                    ? "border-neutral-200 bg-neutral-50/60 dark:border-neutral-800 dark:bg-neutral-950/60"
                                    : "border-dashed border-neutral-300 bg-neutral-100/50 opacity-75 dark:border-neutral-700 dark:bg-neutral-900/30"
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="truncate text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                                    {item.title || `Entry #${iIdx + 1}`}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={iIdx === 0}
                                      onClick={() =>
                                        updateSection(section.id, (sec) => ({
                                          ...sec,
                                          items: moveInArray(sec.items, iIdx, -1),
                                        }))
                                      }
                                      className="rounded border border-neutral-200 p-1 text-neutral-600 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-300"
                                    >
                                      <ArrowUp size={11} />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={iIdx === section.items.length - 1}
                                      onClick={() =>
                                        updateSection(section.id, (sec) => ({
                                          ...sec,
                                          items: moveInArray(sec.items, iIdx, 1),
                                        }))
                                      }
                                      className="rounded border border-neutral-200 p-1 text-neutral-600 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-300"
                                    >
                                      <ArrowDown size={11} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateItem(section.id, item.id, (it) => ({
                                          ...it,
                                          is_visible: !it.is_visible,
                                        }))
                                      }
                                      className="inline-flex items-center gap-1 rounded border border-neutral-200 px-2 py-0.5 text-[10px] font-medium text-neutral-700 dark:border-neutral-700 dark:text-neutral-200"
                                    >
                                      {item.is_visible ? (
                                        <Eye size={11} />
                                      ) : (
                                        <EyeOff size={11} />
                                      )}
                                      {item.is_visible ? "Hide" : "Show"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateSection(section.id, (sec) => ({
                                          ...sec,
                                          items: sec.items.filter(
                                            (x) => x.id !== item.id,
                                          ),
                                        }))
                                      }
                                      className="rounded border border-red-200 p-1 text-red-600 dark:border-red-900/60 dark:text-red-400"
                                    >
                                      <Trash2 size={11} />
                                    </button>
                                  </div>
                                </div>

                                {section.section_type === "skills" ? (
                                  <div className="space-y-3">
                                    <Field label="Category Name">
                                      <TextInput
                                        value={item.title}
                                        onChange={(e) =>
                                          updateItem(section.id, item.id, (it) => ({
                                            ...it,
                                            title: e.target.value,
                                          }))
                                        }
                                        placeholder="e.g. Frontend, Backend, Tools"
                                      />
                                    </Field>
                                    <Field label="Skills (comma-separated)">
                                      <TextInput
                                        value={item.tags.join(", ")}
                                        onChange={(e) =>
                                          updateItem(section.id, item.id, (it) => ({
                                            ...it,
                                            tags: e.target.value
                                              .split(",")
                                              .map((s) => s.trim())
                                              .filter(Boolean),
                                          }))
                                        }
                                        placeholder="HTML, CSS, Tailwind, JS, ReactJS"
                                      />
                                    </Field>
                                  </div>
                                ) : (
                                  <div className="space-y-3">
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                      <Field
                                        label={
                                          section.section_type === "projects"
                                            ? "Project Title"
                                            : section.section_type === "experience"
                                              ? "Role / Position"
                                              : section.section_type === "education"
                                                ? "Institute"
                                                : "Title / Label"
                                        }
                                      >
                                        <TextInput
                                          value={item.title}
                                          onChange={(e) =>
                                            updateItem(
                                              section.id,
                                              item.id,
                                              (it) => ({
                                                ...it,
                                                title: e.target.value,
                                              }),
                                            )
                                          }
                                        />
                                      </Field>
                                      <Field label="Date / Period">
                                        <TextInput
                                          value={item.date_label ?? ""}
                                          onChange={(e) =>
                                            updateItem(
                                              section.id,
                                              item.id,
                                              (it) => ({
                                                ...it,
                                                date_label: e.target.value,
                                              }),
                                            )
                                          }
                                          placeholder="e.g. Nov - Dec 2024"
                                        />
                                      </Field>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                      <Field
                                        label={
                                          section.section_type === "projects"
                                            ? "Subtitle / Description"
                                            : section.section_type === "experience"
                                              ? "Company / Organization"
                                              : section.section_type === "education"
                                                ? "Degree & Field"
                                                : "Subtitle / Detail"
                                        }
                                      >
                                        <TextInput
                                          value={item.subtitle ?? ""}
                                          onChange={(e) =>
                                            updateItem(
                                              section.id,
                                              item.id,
                                              (it) => ({
                                                ...it,
                                                subtitle: e.target.value,
                                              }),
                                            )
                                          }
                                        />
                                      </Field>
                                      <Field
                                        label={
                                          section.section_type === "education"
                                            ? "CGPA / Score"
                                            : "Location / Meta (optional)"
                                        }
                                      >
                                        <TextInput
                                          value={
                                            section.section_type === "education"
                                              ? (item.meta_left ?? "")
                                              : (item.location ?? "")
                                          }
                                          onChange={(e) =>
                                            updateItem(section.id, item.id, (it) =>
                                              section.section_type === "education"
                                                ? { ...it, meta_left: e.target.value }
                                                : { ...it, location: e.target.value },
                                            )
                                          }
                                        />
                                      </Field>
                                    </div>

                                    {section.section_type === "achievements" && (
                                      <Field label="Description">
                                        <TextInput
                                          value={item.body ?? ""}
                                          onChange={(e) =>
                                            updateItem(
                                              section.id,
                                              item.id,
                                              (it) => ({
                                                ...it,
                                                body: e.target.value,
                                              }),
                                            )
                                          }
                                        />
                                      </Field>
                                    )}

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                      <div className="grid grid-cols-[1fr_80px] gap-2">
                                        <Field label="Project / Entry URL">
                                          <TextInput
                                            value={item.url ?? ""}
                                            onChange={(e) =>
                                              updateItem(
                                                section.id,
                                                item.id,
                                                (it) => ({
                                                  ...it,
                                                  url: e.target.value,
                                                }),
                                              )
                                            }
                                            placeholder="https://..."
                                          />
                                        </Field>
                                        <Field label="Label">
                                          <TextInput
                                            value={item.url_label ?? ""}
                                            onChange={(e) =>
                                              updateItem(
                                                section.id,
                                                item.id,
                                                (it) => ({
                                                  ...it,
                                                  url_label: e.target.value,
                                                }),
                                              )
                                            }
                                            placeholder="Live"
                                          />
                                        </Field>
                                      </div>
                                      {section.section_type === "projects" && (
                                        <div className="grid grid-cols-[1fr_80px] gap-2">
                                          <Field label="Secondary URL">
                                            <TextInput
                                              value={item.secondary_url ?? ""}
                                              onChange={(e) =>
                                                updateItem(
                                                  section.id,
                                                  item.id,
                                                  (it) => ({
                                                    ...it,
                                                    secondary_url: e.target.value,
                                                  }),
                                                )
                                              }
                                              placeholder="https://github.com/..."
                                            />
                                          </Field>
                                          <Field label="Label">
                                            <TextInput
                                              value={item.secondary_url_label ?? ""}
                                              onChange={(e) =>
                                                updateItem(
                                                  section.id,
                                                  item.id,
                                                  (it) => ({
                                                    ...it,
                                                    secondary_url_label:
                                                      e.target.value,
                                                  }),
                                                )
                                              }
                                              placeholder="Github"
                                            />
                                          </Field>
                                        </div>
                                      )}
                                    </div>

                                    {(section.section_type === "projects" ||
                                      section.section_type === "experience") && (
                                      <Field
                                        label={
                                          section.section_type === "projects"
                                            ? "Tech Stack"
                                            : "Skills / Technologies (optional)"
                                        }
                                      >
                                        <TagInput
                                          value={item.tags}
                                          onChange={(next) =>
                                            updateItem(
                                              section.id,
                                              item.id,
                                              (it) => ({ ...it, tags: next }),
                                            )
                                          }
                                        />
                                      </Field>
                                    )}

                                    <div className="space-y-2 border-t border-neutral-200 pt-2.5 dark:border-neutral-800">
                                      <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
                                          Bullet Points ([Link](url) & **bold**)
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateItem(
                                              section.id,
                                              item.id,
                                              (it) => ({
                                                ...it,
                                                bullets: [
                                                  ...it.bullets,
                                                  {
                                                    id: uid("b"),
                                                    text: "",
                                                    sub_bullets: [],
                                                  },
                                                ],
                                              }),
                                            )
                                          }
                                          className="inline-flex items-center gap-1 rounded border border-neutral-300 bg-white px-2 py-0.5 text-[11px] font-medium text-neutral-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                                        >
                                          <Plus size={11} /> Bullet
                                        </button>
                                      </div>

                                      {item.bullets.map((bullet, bIdx) => (
                                        <div
                                          key={bullet.id}
                                          className="space-y-1.5 rounded-lg border border-neutral-200/80 bg-white p-2 dark:border-neutral-800 dark:bg-neutral-900"
                                        >
                                          <div className="flex items-start gap-1.5">
                                            <TextArea
                                              rows={2}
                                              value={bullet.text}
                                              onChange={(e) =>
                                                updateItem(
                                                  section.id,
                                                  item.id,
                                                  (it) => ({
                                                    ...it,
                                                    bullets: it.bullets.map((b) =>
                                                      b.id === bullet.id
                                                        ? {
                                                            ...b,
                                                            text: e.target.value,
                                                          }
                                                        : b,
                                                    ),
                                                  }),
                                                )
                                              }
                                              className="min-h-[52px] flex-1 py-1.5 text-xs"
                                              placeholder="Action verb + outcome..."
                                            />
                                            <div className="flex flex-col gap-1">
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  openLinkInserter((md) =>
                                                    updateItem(
                                                      section.id,
                                                      item.id,
                                                      (it) => ({
                                                        ...it,
                                                        bullets: it.bullets.map(
                                                          (b) =>
                                                            b.id === bullet.id
                                                              ? {
                                                                  ...b,
                                                                  text: `${b.text}${b.text ? " " : ""}${md}`,
                                                                }
                                                              : b,
                                                        ),
                                                      }),
                                                    ),
                                                  )
                                                }
                                                className="rounded border border-blue-200 p-1 text-blue-600 dark:border-blue-900/60 dark:text-blue-400"
                                                title="Insert clickable link"
                                              >
                                                <Link2 size={12} />
                                              </button>
                                              <button
                                                type="button"
                                                disabled={bIdx === 0}
                                                onClick={() =>
                                                  updateItem(
                                                    section.id,
                                                    item.id,
                                                    (it) => ({
                                                      ...it,
                                                      bullets: moveInArray(
                                                        it.bullets,
                                                        bIdx,
                                                        -1,
                                                      ),
                                                    }),
                                                  )
                                                }
                                                className="rounded border border-neutral-200 p-1 text-neutral-500 disabled:opacity-30 dark:border-neutral-700"
                                              >
                                                <ArrowUp size={10} />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  updateItem(
                                                    section.id,
                                                    item.id,
                                                    (it) => ({
                                                      ...it,
                                                      bullets: it.bullets.filter(
                                                        (b) => b.id !== bullet.id,
                                                      ),
                                                    }),
                                                  )
                                                }
                                                className="rounded border border-red-200 p-1 text-red-500 dark:border-red-900/60"
                                              >
                                                <Trash2 size={11} />
                                              </button>
                                            </div>
                                          </div>

                                          {(bullet.sub_bullets ?? []).map(
                                            (sub, subIdx) => (
                                              <div
                                                key={subIdx}
                                                className="flex items-center gap-1.5 pl-4"
                                              >
                                                <span className="text-[10px] text-neutral-400">
                                                  ◦
                                                </span>
                                                <TextInput
                                                  value={sub}
                                                  onChange={(e) =>
                                                    updateItem(
                                                      section.id,
                                                      item.id,
                                                      (it) => ({
                                                        ...it,
                                                        bullets: it.bullets.map(
                                                          (b) =>
                                                            b.id === bullet.id
                                                              ? {
                                                                  ...b,
                                                                  sub_bullets: (
                                                                    b.sub_bullets ??
                                                                    []
                                                                  ).map(
                                                                    (sx, idx2) =>
                                                                      idx2 === subIdx
                                                                        ? e.target
                                                                            .value
                                                                        : sx,
                                                                  ),
                                                                }
                                                              : b,
                                                        ),
                                                      }),
                                                    )
                                                  }
                                                  className="py-1 text-xs"
                                                  placeholder="Sub-bullet..."
                                                />
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    openLinkInserter((md) =>
                                                      updateItem(
                                                        section.id,
                                                        item.id,
                                                        (it) => ({
                                                          ...it,
                                                          bullets: it.bullets.map(
                                                            (b) =>
                                                              b.id === bullet.id
                                                                ? {
                                                                    ...b,
                                                                    sub_bullets: (
                                                                      b.sub_bullets ??
                                                                      []
                                                                    ).map(
                                                                      (sx, idx2) =>
                                                                        idx2 ===
                                                                        subIdx
                                                                          ? `${sx}${sx ? " " : ""}${md}`
                                                                          : sx,
                                                                    ),
                                                                  }
                                                                : b,
                                                          ),
                                                        }),
                                                      ),
                                                    )
                                                  }
                                                  className="rounded border border-blue-200 p-1 text-blue-600 dark:border-blue-900/60"
                                                >
                                                  <Link2 size={11} />
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    updateItem(
                                                      section.id,
                                                      item.id,
                                                      (it) => ({
                                                        ...it,
                                                        bullets: it.bullets.map(
                                                          (b) =>
                                                            b.id === bullet.id
                                                              ? {
                                                                  ...b,
                                                                  sub_bullets: (
                                                                    b.sub_bullets ??
                                                                    []
                                                                  ).filter(
                                                                    (_, idx2) =>
                                                                      idx2 !== subIdx,
                                                                  ),
                                                                }
                                                              : b,
                                                        ),
                                                      }),
                                                    )
                                                  }
                                                  className="rounded border border-red-200 p-1 text-red-500 dark:border-red-900/60"
                                                >
                                                  <X size={11} />
                                                </button>
                                              </div>
                                            ),
                                          )}
                                          <button
                                            type="button"
                                            onClick={() =>
                                              updateItem(
                                                section.id,
                                                item.id,
                                                (it) => ({
                                                  ...it,
                                                  bullets: it.bullets.map((b) =>
                                                    b.id === bullet.id
                                                      ? {
                                                          ...b,
                                                          sub_bullets: [
                                                            ...(b.sub_bullets ?? []),
                                                            "",
                                                          ],
                                                        }
                                                      : b,
                                                  ),
                                                }),
                                              )
                                            }
                                            className="pl-1 text-[10px] font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200"
                                          >
                                            + Add nested sub-bullet
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Add New Section Bar at bottom of Sections list */}
            <div className="flex flex-col gap-2 rounded-2xl border border-dashed border-neutral-300 bg-white p-4 dark:border-neutral-700 dark:bg-neutral-900/40 sm:flex-row sm:items-end">
              <div className="sm:w-44">
                <Field label="Add Section Type">
                  <Select
                    value={newSectionType}
                    onChange={(e) =>
                      setNewSectionType(e.target.value as ResumeSectionType)
                    }
                  >
                    {RESUME_SECTION_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <div className="flex-1">
                <Field label="Heading Title (optional)">
                  <TextInput
                    value={newSectionTitle}
                    onChange={(e) => setNewSectionTitle(e.target.value)}
                    placeholder={
                      RESUME_SECTION_TYPES.find((t) => t.value === newSectionType)
                        ?.defaultTitle ?? "SECTION"
                    }
                  />
                </Field>
              </div>
              <PrimaryButton
                type="button"
                className="gap-1.5 text-xs"
                onClick={() => {
                  const defTitle =
                    RESUME_SECTION_TYPES.find((t) => t.value === newSectionType)
                      ?.defaultTitle ?? "CUSTOM";
                  const secId = uid("sec");
                  const newSec: ResumeSectionWithItems = {
                    id: secId,
                    resume_id: draft.id,
                    section_type: newSectionType,
                    title: newSectionTitle.trim() || defTitle,
                    sort_order: draft.sections.length,
                    is_visible: true,
                    created_at: new Date().toISOString(),
                    items: [],
                  };
                  updateDraft((p) => ({
                    ...p,
                    sections: [...p.sections, newSec],
                  }));
                  setExpandedCard(secId);
                  setNewSectionTitle("");
                }}
              >
                <Plus size={14} /> Add Section
              </PrimaryButton>
            </div>
          </div>

          {/* Right: Live Preview Panel (independently scrollable on desktop, prints cleanly to PDF!) */}
          <div
            ref={previewRef}
            className="print:static print:max-h-none print:overflow-visible xl:sticky xl:top-0 xl:max-h-[calc(100vh-11rem)] xl:overflow-y-auto"
          >
            <div className="overflow-x-auto rounded-2xl border border-neutral-200 bg-neutral-200/70 p-3 dark:border-neutral-800 dark:bg-neutral-900 sm:p-4 print:overflow-visible print:rounded-none print:border-0 print:bg-white print:p-0">
              <ResumePreview resume={draft} />
            </div>
          </div>
        </div>
      )}

      {/* Export Current Resume JSON Modal */}
      {showExportModal && (
        <div className="print:hidden fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl border border-neutral-200 bg-white shadow-2xl dark:border-neutral-800 dark:bg-neutral-950">
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 dark:border-neutral-800">
              <div>
                <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-50">
                  Export Open Resume JSON
                </h3>
                <p className="text-xs text-neutral-500">
                  Contains only &ldquo;{draft?.name}&rdquo;. Edit, add, or remove sections/items and re-import via Import JSON.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-5">
              <pre className="max-h-[50vh] overflow-auto rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-[11px] leading-relaxed text-neutral-800 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200">
                {exportJsonText}
              </pre>
            </div>
            <div className="flex flex-wrap justify-end gap-2 border-t border-neutral-200 px-5 py-3 dark:border-neutral-800">
              <GhostButton
                type="button"
                onClick={handleDownloadJson}
                className="gap-1.5 text-xs"
              >
                <Download size={14} /> Download .json
              </GhostButton>
              <PrimaryButton
                type="button"
                onClick={() => void handleCopyJson()}
                className="gap-1.5 text-xs"
              >
                {copiedJson ? <Check size={14} /> : <Copy size={14} />}
                {copiedJson ? "Copied!" : "Copy JSON"}
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}

      {/* Import JSON Modal */}
      {showImportModal && (
        <div className="print:hidden fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-neutral-200 bg-white shadow-2xl dark:border-neutral-800 dark:bg-neutral-950">
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 dark:border-neutral-800">
              <div>
                <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-50">
                  Import / Update Resume from JSON
                </h3>
                <p className="text-xs text-neutral-500">
                  Paste or upload updated JSON — the resume immediately updates to reflect everything added, edited, or removed.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-auto p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4 text-xs">
                  <label
                    className={`flex items-center gap-1.5 font-medium ${
                      !draft || isNewDraft
                        ? "cursor-not-allowed opacity-40"
                        : "cursor-pointer"
                    }`}
                  >
                    <input
                      type="radio"
                      name="import-mode"
                      disabled={!draft || isNewDraft}
                      checked={importMode === "update"}
                      onChange={() => setImportMode("update")}
                    />
                    Update current resume
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5 font-medium">
                    <input
                      type="radio"
                      name="import-mode"
                      checked={importMode === "new"}
                      onChange={() => setImportMode("new")}
                    />
                    Create new version
                  </label>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100">
                  <Upload size={13} /> Upload .json file
                  <input
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const text = await file.text();
                      setImportJsonText(text);
                      setImportError(null);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>

              <TextArea
                rows={12}
                value={importJsonText}
                onChange={(e) => {
                  setImportJsonText(e.target.value);
                  setImportError(null);
                }}
                placeholder='{ "resume_meta": { ... }, "sections": [ ... ] }'
                className="font-mono text-xs"
              />

              {importError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                  {importError}
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 border-t border-neutral-200 px-5 py-3 dark:border-neutral-800">
              <GhostButton
                type="button"
                onClick={() => setShowImportModal(false)}
                className="text-xs"
              >
                Cancel
              </GhostButton>
              <PrimaryButton
                type="button"
                disabled={!importJsonText.trim()}
                onClick={handleApplyImport}
                className="text-xs"
              >
                Apply JSON to Resume
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}

      {/* Inline Insert Link Modal */}
      {linkModalTarget && (
        <div className="print:hidden fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form
            className="w-full max-w-md space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl dark:border-neutral-800 dark:bg-neutral-950"
            onSubmit={(e) => {
              e.preventDefault();
              const safeLabel = linkLabel.trim() || "Link";
              const safeUrl = linkUrl.trim();
              if (!safeUrl) return;
              linkModalTarget.apply(`[${safeLabel}](${safeUrl})`);
              setLinkModalTarget(null);
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-50">
                Insert Clickable Link
              </h3>
              <button
                type="button"
                onClick={() => setLinkModalTarget(null)}
                className="rounded p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X size={16} />
              </button>
            </div>
            <Field label="Link Text">
              <TextInput
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                placeholder="e.g. Securigeek (France)"
                autoFocus
                required
              />
            </Field>
            <Field label="URL">
              <TextInput
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://example.com"
                required
              />
            </Field>
            <div className="flex justify-end gap-2">
              <GhostButton
                type="button"
                onClick={() => setLinkModalTarget(null)}
                className="text-xs"
              >
                Cancel
              </GhostButton>
              <PrimaryButton type="submit" className="text-xs">
                Insert
              </PrimaryButton>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
