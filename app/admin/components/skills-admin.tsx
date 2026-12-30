"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ArrowDown,
  ArrowUp,
  Ban,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  DangerButton,
  Field,
  GhostButton,
  PrimaryButton,
  TextArea,
  TextInput,
} from "@/app/components/forms/fields";
import { SKILL_ICON_OPTIONS, SkillIcon } from "@/lib/skills/icons";
import type { SkillCategoryWithSkills } from "@/lib/types/portfolio";
import {
  asOptionalText,
  asUuidOrNull,
  extractJsonItems,
  JsonTransferControls,
  normalizeStringList,
  type JsonImportMode,
} from "./json-transfer";

type SkillsAdminProps = {
  supabase: SupabaseClient;
  categories: SkillCategoryWithSkills[];
  busy: boolean;
  setBusy: (v: boolean) => void;
  setBanner: (b: { kind: "success" | "error"; text: string } | null) => void;
  reload: () => Promise<void>;
  triggerRevalidate: () => Promise<void>;
};

export function SkillsAdmin({
  supabase,
  categories,
  busy,
  setBusy,
  setBanner,
  reload,
  triggerRevalidate,
}: SkillsAdminProps) {
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [iconPreset, setIconPreset] = useState("code");
  const [iconCustom, setIconCustom] = useState("");
  const [description, setDescription] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [isVisible, setIsVisible] = useState(true);
  const [iconMenuOpen, setIconMenuOpen] = useState(false);
  const iconMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!iconMenuOpen) return;
    const onPointerDown = (ev: MouseEvent) => {
      if (
        iconMenuRef.current &&
        !iconMenuRef.current.contains(ev.target as Node)
      ) {
        setIconMenuOpen(false);
      }
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setIconMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [iconMenuOpen]);

  const previewIcon = iconCustom.trim() || iconPreset || null;
  const selectedPresetOption =
    SKILL_ICON_OPTIONS.find((o) => o.value === iconPreset) ??
    SKILL_ICON_OPTIONS[0];

  const resetForm = () => {
    setEditId(null);
    setName("");
    setIconPreset("code");
    setIconCustom("");
    setDescription("");
    setSkillsText("");
    setIsVisible(true);
  };

  const startEdit = (cat: SkillCategoryWithSkills) => {
    const rawIcon = cat.icon ?? "";
    const isPreset = SKILL_ICON_OPTIONS.some((o) => o.value === rawIcon);
    setEditId(cat.id);
    setName(cat.name);
    setIconPreset(isPreset ? rawIcon : "");
    setIconCustom(isPreset ? "" : rawIcon);
    setDescription(cat.description ?? "");
    setSkillsText(cat.skills.map((s) => s.name).join(", "));
    setIsVisible(cat.is_visible !== false);
  };

  const toggleCategoryVisibility = async (cat: SkillCategoryWithSkills) => {
    setBusy(true);
    setBanner(null);
    const { error } = await supabase
      .from("skill_categories")
      .update({ is_visible: !cat.is_visible })
      .eq("id", cat.id);
    if (error) {
      setBanner({ kind: "error", text: error.message });
    } else {
      await reload();
      await triggerRevalidate();
    }
    setBusy(false);
  };

  const moveCategory = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= categories.length) return;
    setBusy(true);
    setBanner(null);
    const a = categories[index];
    const b = categories[target];
    const [r1, r2] = await Promise.all([
      supabase.from("skill_categories").update({ sort_order: target }).eq("id", a.id),
      supabase.from("skill_categories").update({ sort_order: index }).eq("id", b.id),
    ]);
    if (r1.error || r2.error) {
      setBanner({ kind: "error", text: (r1.error || r2.error)!.message });
    } else {
      await reload();
      await triggerRevalidate();
    }
    setBusy(false);
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!name.trim()) return;

    setBusy(true);
    setBanner(null);

    const iconVal = iconCustom.trim() || iconPreset || null;
    const parsedSkills = skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      let categoryId = editId;

      if (editId) {
        const { error } = await supabase
          .from("skill_categories")
          .update({
            name: name.trim(),
            description: description.trim() || null,
            icon: iconVal,
            is_visible: isVisible,
          })
          .eq("id", editId);
        if (error) throw error;

        const { error: delErr } = await supabase
          .from("skills")
          .delete()
          .eq("category_id", editId);
        if (delErr) throw delErr;
      } else {
        const { data, error } = await supabase
          .from("skill_categories")
          .insert({
            name: name.trim(),
            description: description.trim() || null,
            icon: iconVal,
            sort_order: categories.length,
            is_visible: isVisible,
          })
          .select("id")
          .single();
        if (error) throw error;
        categoryId = data.id;
      }

      if (categoryId && parsedSkills.length > 0) {
        const rows = parsedSkills.map((skillName, idx) => ({
          category_id: categoryId,
          name: skillName,
          sort_order: idx,
        }));
        const { error: insErr } = await supabase.from("skills").insert(rows);
        if (insErr) throw insErr;
      }

      setBanner({
        kind: "success",
        text: editId ? "Skill category updated." : "Skill category added.",
      });
      resetForm();
      await reload();
      await triggerRevalidate();
    } catch (err) {
      setBanner({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to save skill category.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
      {/* Left: Categories list (independently scrollable on desktop) */}
      <div className="order-2 lg:order-1 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto lg:pr-1">
        <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/50 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-neutral-900">
                Skill Categories
              </h2>
              <p className="mt-1 text-sm text-neutral-500">
                Rearrange categories, toggle public visibility, or edit comma-separated skills.
              </p>
            </div>
            <JsonTransferControls
              sectionName="Skills"
              fileSlug="skills"
              disabled={busy}
              getExportData={() => ({
                section: "skills",
                _instructions:
                  "Edit, add, remove, or reorder entries in items[]. Each entry needs name (required) and skills (array of strings). Optional: id, description, icon (preset name, emoji, URL, or <svg>), is_visible (boolean). Return valid JSON only.",
                items: categories.map((cat) => ({
                  id: cat.id,
                  name: cat.name,
                  description: cat.description ?? "",
                  icon: cat.icon ?? "",
                  is_visible: Boolean(cat.is_visible),
                  sort_order: cat.sort_order,
                  skills: (cat.skills ?? []).map((s) => s.name),
                })),
              })}
              onImport={async (parsed, mode: JsonImportMode) => {
                const items = extractJsonItems(parsed);
                const normalized = items.map((item, idx) => {
                  const name = asOptionalText(item.name);
                  if (!name) {
                    throw new Error(`Item #${idx + 1} is missing a required "name".`);
                  }
                  return {
                    id: asUuidOrNull(item.id),
                    name,
                    description: asOptionalText(item.description),
                    icon: asOptionalText(item.icon),
                    is_visible: item.is_visible === undefined ? true : Boolean(item.is_visible),
                    sort_order:
                      typeof item.sort_order === "number" && Number.isFinite(item.sort_order)
                        ? item.sort_order
                        : idx,
                    skills: normalizeStringList(item.skills),
                  };
                });

                setBusy(true);
                setBanner(null);
                try {
                  if (mode === "replace") {
                    const oldCategoryIds = categories.map((c) => c.id);
                    const createdIds: string[] = [];
                    try {
                      for (let i = 0; i < normalized.length; i++) {
                        const cat = normalized[i];
                        const { data: created, error: catErr } = await supabase
                          .from("skill_categories")
                          .insert({
                            name: cat.name,
                            description: cat.description,
                            icon: cat.icon,
                            is_visible: cat.is_visible,
                            sort_order: i,
                          })
                          .select("id")
                          .single();
                        if (catErr) throw catErr;
                        if (created?.id) {
                          createdIds.push(created.id);
                          if (cat.skills.length > 0) {
                            const { error: insErr } = await supabase.from("skills").insert(
                              cat.skills.map((sName, sIdx) => ({
                                category_id: created.id,
                                name: sName,
                                sort_order: sIdx,
                              })),
                            );
                            if (insErr) throw insErr;
                          }
                        }
                      }
                    } catch (insertErr) {
                      if (createdIds.length > 0) {
                        await supabase.from("skills").delete().in("category_id", createdIds);
                        await supabase.from("skill_categories").delete().in("id", createdIds);
                      }
                      throw insertErr;
                    }

                    if (oldCategoryIds.length > 0) {
                      const { error: delSkillsErr } = await supabase
                        .from("skills")
                        .delete()
                        .in("category_id", oldCategoryIds);
                      if (delSkillsErr) throw delSkillsErr;
                      const { error: delCatsErr } = await supabase
                        .from("skill_categories")
                        .delete()
                        .in("id", oldCategoryIds);
                      if (delCatsErr) throw delCatsErr;
                    }
                  } else {
                    const existingIds = new Set(categories.map((c) => c.id));
                    for (let i = 0; i < normalized.length; i++) {
                      const cat = normalized[i];
                      let targetId: string | null = null;
                      const payload = {
                        name: cat.name,
                        description: cat.description,
                        icon: cat.icon,
                        is_visible: cat.is_visible,
                        sort_order: cat.sort_order,
                      };
                      if (cat.id && existingIds.has(cat.id)) {
                        const { error } = await supabase
                          .from("skill_categories")
                          .update(payload)
                          .eq("id", cat.id);
                        if (error) throw error;
                        targetId = cat.id;
                        const { error: delErr } = await supabase
                          .from("skills")
                          .delete()
                          .eq("category_id", targetId);
                        if (delErr) throw delErr;
                      } else {
                        const { data: created, error } = await supabase
                          .from("skill_categories")
                          .insert(payload)
                          .select("id")
                          .single();
                        if (error) throw error;
                        targetId = created?.id ?? null;
                      }

                      if (targetId && cat.skills.length > 0) {
                        const { error: insErr } = await supabase.from("skills").insert(
                          cat.skills.map((sName, sIdx) => ({
                            category_id: targetId,
                            name: sName,
                            sort_order: sIdx,
                          })),
                        );
                        if (insErr) throw insErr;
                      }
                    }
                  }

                  setBanner({
                    kind: "success",
                    text: `Imported ${normalized.length} skill categor${normalized.length === 1 ? "y" : "ies"}.`,
                  });
                  resetForm();
                  await reload();
                  await triggerRevalidate();
                } finally {
                  setBusy(false);
                }
              }}
            />
          </div>

          {categories.length === 0 ? (
            <div className="rounded-xl border border-dashed border-neutral-300 px-4 py-8 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
              No skill categories yet. Add one using the form.
            </div>
          ) : (
            <div className="space-y-3">
              {categories.map((cat, idx) => (
                <div
                  key={cat.id}
                  className={`rounded-xl border p-4 transition-colors ${
                    cat.is_visible
                      ? "border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950/60"
                      : "border-dashed border-neutral-300 bg-neutral-50/70 opacity-75 dark:border-neutral-700 dark:bg-neutral-900/40"
                  }`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      {cat.icon ? (
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                          <SkillIcon icon={cat.icon} className="h-5 w-5" />
                        </div>
                      ) : null}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
                            {cat.name}
                          </h3>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              cat.is_visible
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                            }`}
                          >
                            {cat.is_visible ? "Visible" : "Hidden"}
                          </span>
                        </div>
                        {cat.description ? (
                          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                            {cat.description}
                          </p>
                        ) : null}
                        <p className="mt-2 text-xs text-neutral-700 dark:text-neutral-300">
                          {cat.skills.length > 0
                            ? cat.skills.map((s) => s.name).join(", ")
                            : "No skills listed"}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={busy || idx === 0}
                        onClick={() => void moveCategory(idx, -1)}
                        className="rounded-lg border border-neutral-200 p-1.5 text-neutral-600 hover:bg-neutral-100 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                        title="Move up"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={busy || idx === categories.length - 1}
                        onClick={() => void moveCategory(idx, 1)}
                        className="rounded-lg border border-neutral-200 p-1.5 text-neutral-600 hover:bg-neutral-100 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                        title="Move down"
                      >
                        <ArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void toggleCategoryVisibility(cat)}
                        className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                      >
                        {cat.is_visible ? <Eye size={13} /> : <EyeOff size={13} />}
                        {cat.is_visible ? "Hide" : "Show"}
                      </button>
                      <GhostButton
                        type="button"
                        disabled={busy}
                        className="px-2.5 py-1.5 text-xs"
                        onClick={() => startEdit(cat)}
                      >
                        Edit
                      </GhostButton>
                      <DangerButton
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          if (!window.confirm(`Delete "${cat.name}" category?`)) return;
                          setBusy(true);
                          const { error } = await supabase
                            .from("skill_categories")
                            .delete()
                            .eq("id", cat.id);
                          if (error) {
                            setBanner({ kind: "error", text: error.message });
                          } else {
                            setBanner({ kind: "success", text: "Category deleted." });
                            if (editId === cat.id) resetForm();
                            await reload();
                            await triggerRevalidate();
                          }
                          setBusy(false);
                        }}
                      >
                        Delete
                      </DangerButton>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Right: Simple Category Form (independently scrollable on desktop) */}
      <div className="order-1 lg:order-2 lg:sticky lg:top-0 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto lg:pr-1">
        <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/50 sm:p-6">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
              {editId ? "Edit Skill Category" : "Add Skill Category"}
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
              Keep it simple: category icon, description, and comma-separated skills.
            </p>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <Field label="Category Name">
              <TextInput
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Frontend, Backend, Languages, Tools"
                required
              />
            </Field>

            <Field label="Preset Icon">
              <div ref={iconMenuRef} className="relative">
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={iconMenuOpen}
                  onClick={() => setIconMenuOpen((prev) => !prev)}
                  className="flex h-[38px] w-full items-center justify-between gap-2 rounded-lg border border-neutral-300 bg-white px-3 text-left text-sm text-neutral-900 transition-colors hover:border-neutral-400 focus:border-neutral-900 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:hover:border-neutral-600 dark:focus:border-neutral-200"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                      {iconPreset ? (
                        <SkillIcon icon={iconPreset} className="h-3.5 w-3.5" />
                      ) : (
                        <Ban className="h-3.5 w-3.5 text-neutral-400" />
                      )}
                    </span>
                    <span className="truncate">{selectedPresetOption.label}</span>
                  </span>
                  <ChevronDown
                    size={16}
                    className={`shrink-0 text-neutral-500 transition-transform ${
                      iconMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {iconMenuOpen && (
                  <div
                    role="listbox"
                    aria-label="Preset icons"
                    className="absolute left-0 right-0 z-30 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-neutral-200 bg-white p-1.5 shadow-lg dark:border-neutral-700 dark:bg-neutral-900"
                  >
                    {SKILL_ICON_OPTIONS.map((opt) => {
                      const isSelected = iconPreset === opt.value;
                      return (
                        <button
                          key={opt.value || "__none__"}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            setIconPreset(opt.value);
                            if (opt.value) setIconCustom("");
                            setIconMenuOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                            isSelected
                              ? "bg-neutral-100 font-medium text-neutral-900 dark:bg-neutral-800 dark:text-neutral-50"
                              : "text-neutral-700 hover:bg-neutral-50 dark:text-neutral-200 dark:hover:bg-neutral-800/60"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-700 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200">
                              {opt.value ? (
                                <SkillIcon icon={opt.value} className="h-4 w-4" />
                              ) : (
                                <Ban className="h-3.5 w-3.5 text-neutral-400" />
                              )}
                            </span>
                            <span className="truncate">{opt.label}</span>
                          </span>
                          {isSelected && (
                            <Check size={14} className="shrink-0 text-neutral-900 dark:text-neutral-100" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </Field>

            <Field label="Or Custom Emoji / Image URL / SVG Icon Code">
              <TextArea
                value={iconCustom}
                onChange={(e) => setIconCustom(e.target.value)}
                rows={2}
                className="min-h-[68px] font-mono text-xs"
                placeholder='💻  or  https://.../icon.png  or  <svg ...>...</svg>'
              />
              {previewIcon && (
                <div className="mt-2 flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white shadow-sm dark:bg-neutral-800">
                    <SkillIcon icon={previewIcon} className="h-4 w-4" />
                  </span>
                  <span>Icon preview</span>
                </div>
              )}
            </Field>

            <Field label="Short Description (optional)">
              <TextArea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                className="min-h-[68px]"
                placeholder="Short one-line description for this category"
              />
            </Field>

            <Field label="Skills (comma-separated)">
              <TextArea
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                rows={3}
                className="min-h-[84px]"
                placeholder="HTML, CSS, Bootstrap, Tailwind, JS, ReactJS"
                required
              />
            </Field>

            <Field label="Public Visibility">
              <label className="flex h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950">
                <input
                  type="checkbox"
                  checked={isVisible}
                  onChange={(e) => setIsVisible(e.target.checked)}
                  className="h-4 w-4 accent-neutral-900 dark:accent-neutral-100"
                />
                <span>{isVisible ? "Visible on public /skills page" : "Hidden from public"}</span>
              </label>
            </Field>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <PrimaryButton type="submit" disabled={busy}>
                {editId ? "Update Category" : "Add Category"}
              </PrimaryButton>
              {editId && (
                <GhostButton type="button" onClick={resetForm}>
                  Cancel
                </GhostButton>
              )}
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
