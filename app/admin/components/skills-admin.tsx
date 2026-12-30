"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  FolderPlus,
  Plus,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  DangerButton,
  Field,
  GhostButton,
  PrimaryButton,
  Select,
  TextArea,
  TextInput,
} from "@/app/components/forms/fields";
import { SKILL_ICON_OPTIONS, SkillIcon } from "@/lib/skills/icons";
import type {
  SkillCategoryRow,
  SkillCategoryWithSkills,
  SkillRow,
} from "@/lib/types/portfolio";
import { SKILL_PROFICIENCY_LEVELS } from "@/lib/types/portfolio";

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
  const [formTab, setFormTab] = useState<"skill" | "category">("skill");

  // Category form
  const [catEditId, setCatEditId] = useState<string | null>(null);
  const [catName, setCatName] = useState("");
  const [catDescription, setCatDescription] = useState("");
  const [catIcon, setCatIcon] = useState("code");
  const [catCustomIcon, setCatCustomIcon] = useState("");
  const [catSortOrder, setCatSortOrder] = useState("0");
  const [catVisible, setCatVisible] = useState(true);

  // Skill form
  const [skillEditId, setSkillEditId] = useState<string | null>(null);
  const [skillCategoryId, setSkillCategoryId] = useState<string>("");
  const [skillName, setSkillName] = useState("");
  const [skillIcon, setSkillIcon] = useState("");
  const [skillCustomIcon, setSkillCustomIcon] = useState("");
  const [skillProficiency, setSkillProficiency] = useState("");
  const [skillDescription, setSkillDescription] = useState("");
  const [skillUrl, setSkillUrl] = useState("");
  const [skillSortOrder, setSkillSortOrder] = useState("0");
  const [skillVisible, setSkillVisible] = useState(true);

  const effectiveSkillCategoryId = useMemo(() => {
    if (skillCategoryId && categories.some((c) => c.id === skillCategoryId)) {
      return skillCategoryId;
    }
    return categories[0]?.id ?? "";
  }, [categories, skillCategoryId]);

  const resetCategoryForm = () => {
    setCatEditId(null);
    setCatName("");
    setCatDescription("");
    setCatIcon("code");
    setCatCustomIcon("");
    setCatSortOrder(String(categories.length));
    setCatVisible(true);
  };

  const resetSkillForm = () => {
    setSkillEditId(null);
    setSkillName("");
    setSkillIcon("");
    setSkillCustomIcon("");
    setSkillProficiency("");
    setSkillDescription("");
    setSkillUrl("");
    setSkillSortOrder("0");
    setSkillVisible(true);
  };

  const startEditCategory = (cat: SkillCategoryRow) => {
    const isPreset = SKILL_ICON_OPTIONS.some((o) => o.value === (cat.icon ?? ""));
    setFormTab("category");
    setCatEditId(cat.id);
    setCatName(cat.name);
    setCatDescription(cat.description ?? "");
    setCatIcon(isPreset ? (cat.icon ?? "") : "");
    setCatCustomIcon(isPreset ? "" : (cat.icon ?? ""));
    setCatSortOrder(String(cat.sort_order ?? 0));
    setCatVisible(cat.is_visible !== false);
  };

  const startEditSkill = (skill: SkillRow) => {
    const isPreset = SKILL_ICON_OPTIONS.some((o) => o.value === (skill.icon ?? ""));
    setFormTab("skill");
    setSkillEditId(skill.id);
    setSkillCategoryId(skill.category_id);
    setSkillName(skill.name);
    setSkillIcon(isPreset ? (skill.icon ?? "") : "");
    setSkillCustomIcon(isPreset ? "" : (skill.icon ?? ""));
    setSkillProficiency(skill.proficiency ?? "");
    setSkillDescription(skill.description ?? "");
    setSkillUrl(skill.url ?? "");
    setSkillSortOrder(String(skill.sort_order ?? 0));
    setSkillVisible(skill.is_visible !== false);
  };

  const toggleCategoryVisibility = async (cat: SkillCategoryRow) => {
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

  const toggleSkillVisibility = async (skill: SkillRow) => {
    setBusy(true);
    setBanner(null);
    const { error } = await supabase
      .from("skills")
      .update({ is_visible: !skill.is_visible })
      .eq("id", skill.id);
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
      supabase
        .from("skill_categories")
        .update({ sort_order: target })
        .eq("id", a.id),
      supabase
        .from("skill_categories")
        .update({ sort_order: index })
        .eq("id", b.id),
    ]);
    if (r1.error || r2.error) {
      setBanner({ kind: "error", text: (r1.error || r2.error)!.message });
    } else {
      await reload();
      await triggerRevalidate();
    }
    setBusy(false);
  };

  const moveSkill = async (
    skills: SkillRow[],
    index: number,
    direction: -1 | 1,
  ) => {
    const target = index + direction;
    if (target < 0 || target >= skills.length) return;
    setBusy(true);
    setBanner(null);
    const a = skills[index];
    const b = skills[target];
    const [r1, r2] = await Promise.all([
      supabase.from("skills").update({ sort_order: target }).eq("id", a.id),
      supabase.from("skills").update({ sort_order: index }).eq("id", b.id),
    ]);
    if (r1.error || r2.error) {
      setBanner({ kind: "error", text: (r1.error || r2.error)!.message });
    } else {
      await reload();
      await triggerRevalidate();
    }
    setBusy(false);
  };

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_420px]">
      {/* Left: Categories & Skills list */}
      <div className="order-2 space-y-5 lg:order-1">
        <section className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/50">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
                Skills by Category
              </h2>
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                Manage categories, individual skills, ordering, and public visibility.
              </p>
            </div>
            <div className="flex gap-2">
              <GhostButton
                type="button"
                onClick={() => {
                  resetCategoryForm();
                  setFormTab("category");
                }}
                className="gap-1.5 text-xs"
              >
                <FolderPlus size={14} /> New Category
              </GhostButton>
              <PrimaryButton
                type="button"
                disabled={categories.length === 0}
                onClick={() => {
                  resetSkillForm();
                  setFormTab("skill");
                }}
                className="gap-1.5 text-xs"
              >
                <Plus size={14} /> New Skill
              </PrimaryButton>
            </div>
          </div>

          {categories.length === 0 ? (
            <div className="rounded-xl border border-dashed border-neutral-300 px-4 py-8 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
              No skill categories yet. Create a category (e.g. Frontend, Backend, Database, Tools) to get started.
            </div>
          ) : (
            <div className="space-y-4">
              {categories.map((cat, catIdx) => (
                <div
                  key={cat.id}
                  className={`rounded-xl border p-4 transition-colors ${
                    cat.is_visible
                      ? "border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950/60"
                      : "border-dashed border-neutral-300 bg-neutral-50/70 opacity-80 dark:border-neutral-700 dark:bg-neutral-900/40"
                  }`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      {cat.icon ? (
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                          <SkillIcon icon={cat.icon} className="h-4 w-4" />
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
                          <span className="text-[11px] text-neutral-500">
                            {cat.skills.length} skill{cat.skills.length === 1 ? "" : "s"}
                          </span>
                        </div>
                        {cat.description ? (
                          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                            {cat.description}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busy || catIdx === 0}
                        onClick={() => void moveCategory(catIdx, -1)}
                        className="rounded-lg border border-neutral-200 p-1.5 text-neutral-600 hover:bg-neutral-100 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                        title="Move category up"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={busy || catIdx === categories.length - 1}
                        onClick={() => void moveCategory(catIdx, 1)}
                        className="rounded-lg border border-neutral-200 p-1.5 text-neutral-600 hover:bg-neutral-100 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                        title="Move category down"
                      >
                        <ArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void toggleCategoryVisibility(cat)}
                        className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                        title={cat.is_visible ? "Hide category" : "Show category"}
                      >
                        {cat.is_visible ? <Eye size={13} /> : <EyeOff size={13} />}
                        {cat.is_visible ? "Hide" : "Show"}
                      </button>
                      <GhostButton
                        type="button"
                        disabled={busy}
                        className="px-2.5 py-1.5 text-xs"
                        onClick={() => startEditCategory(cat)}
                      >
                        Edit
                      </GhostButton>
                      <DangerButton
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          if (
                            !window.confirm(
                              `Delete "${cat.name}" and all ${cat.skills.length} skill(s) inside it?`,
                            )
                          )
                            return;
                          setBusy(true);
                          const { error } = await supabase
                            .from("skill_categories")
                            .delete()
                            .eq("id", cat.id);
                          if (error) {
                            setBanner({ kind: "error", text: error.message });
                          } else {
                            setBanner({ kind: "success", text: "Category deleted." });
                            if (catEditId === cat.id) resetCategoryForm();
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

                  {/* Skills inside category */}
                  <div className="mt-4 space-y-2 border-t border-neutral-200 pt-3 dark:border-neutral-800">
                    {cat.skills.length === 0 ? (
                      <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
                        <span>No skills in this category yet.</span>
                        <button
                          type="button"
                          onClick={() => {
                            resetSkillForm();
                            setSkillCategoryId(cat.id);
                            setFormTab("skill");
                          }}
                          className="font-semibold text-neutral-900 underline dark:text-neutral-100"
                        >
                          Add skill
                        </button>
                      </div>
                    ) : (
                      cat.skills.map((skill, sIdx) => (
                        <div
                          key={skill.id}
                          className={`flex flex-col gap-2 rounded-lg border px-3 py-2 sm:flex-row sm:items-center sm:justify-between ${
                            skill.is_visible
                              ? "border-neutral-200/80 bg-neutral-50/70 dark:border-neutral-800 dark:bg-neutral-900/60"
                              : "border-dashed border-neutral-300 bg-neutral-100/60 opacity-75 dark:border-neutral-700 dark:bg-neutral-900/30"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            {skill.icon ? (
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white text-neutral-700 shadow-sm dark:bg-neutral-800 dark:text-neutral-200">
                                <SkillIcon icon={skill.icon} className="h-3.5 w-3.5" />
                              </span>
                            ) : null}
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">
                                  {skill.name}
                                </p>
                                {skill.proficiency ? (
                                  <span className="rounded bg-neutral-200/80 px-1.5 py-0.5 text-[10px] font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                                    {skill.proficiency}
                                  </span>
                                ) : null}
                                {!skill.is_visible && (
                                  <span className="rounded bg-neutral-200 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                                    Hidden
                                  </span>
                                )}
                              </div>
                              {skill.description ? (
                                <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                                  {skill.description}
                                </p>
                              ) : null}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              disabled={busy || sIdx === 0}
                              onClick={() => void moveSkill(cat.skills, sIdx, -1)}
                              className="rounded border border-neutral-200 p-1 text-neutral-600 hover:bg-neutral-100 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                              title="Move up"
                            >
                              <ArrowUp size={12} />
                            </button>
                            <button
                              type="button"
                              disabled={busy || sIdx === cat.skills.length - 1}
                              onClick={() => void moveSkill(cat.skills, sIdx, 1)}
                              className="rounded border border-neutral-200 p-1 text-neutral-600 hover:bg-neutral-100 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                              title="Move down"
                            >
                              <ArrowDown size={12} />
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void toggleSkillVisibility(skill)}
                              className="inline-flex items-center gap-1 rounded border border-neutral-200 px-2 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                            >
                              {skill.is_visible ? <Eye size={12} /> : <EyeOff size={12} />}
                              {skill.is_visible ? "Hide" : "Show"}
                            </button>
                            <GhostButton
                              type="button"
                              disabled={busy}
                              className="px-2 py-1 text-[11px]"
                              onClick={() => startEditSkill(skill)}
                            >
                              Edit
                            </GhostButton>
                            <DangerButton
                              type="button"
                              disabled={busy}
                              className="px-2 py-1 text-[11px]"
                              onClick={async () => {
                                if (!window.confirm(`Delete "${skill.name}"?`)) return;
                                setBusy(true);
                                const { error } = await supabase
                                  .from("skills")
                                  .delete()
                                  .eq("id", skill.id);
                                if (error) {
                                  setBanner({ kind: "error", text: error.message });
                                } else {
                                  setBanner({ kind: "success", text: "Skill deleted." });
                                  if (skillEditId === skill.id) resetSkillForm();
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
                      ))
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        resetSkillForm();
                        setSkillCategoryId(cat.id);
                        setSkillSortOrder(String(cat.skills.length));
                        setFormTab("skill");
                      }}
                      className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                    >
                      <Plus size={13} /> Add skill to {cat.name}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Right: Forms */}
      <div className="order-1 lg:sticky lg:top-8 lg:order-2">
        <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/50">
          <div className="flex gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-neutral-800">
            <button
              type="button"
              onClick={() => setFormTab("skill")}
              className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                formTab === "skill"
                  ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-950 dark:text-neutral-50"
                  : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
              }`}
            >
              {skillEditId ? "Edit Skill" : "Add Skill"}
            </button>
            <button
              type="button"
              onClick={() => setFormTab("category")}
              className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                formTab === "category"
                  ? "bg-white text-neutral-900 shadow-sm dark:bg-neutral-950 dark:text-neutral-50"
                  : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
              }`}
            >
              {catEditId ? "Edit Category" : "Add Category"}
            </button>
          </div>

          {formTab === "category" ? (
            <form
              className="space-y-4"
              onSubmit={async (ev) => {
                ev.preventDefault();
                setBusy(true);
                setBanner(null);
                const iconVal = catCustomIcon.trim() || catIcon || null;
                const payload = {
                  name: catName.trim(),
                  description: catDescription.trim() || null,
                  icon: iconVal,
                  sort_order: Number.parseInt(catSortOrder, 10) || 0,
                  is_visible: catVisible,
                };
                const res = catEditId
                  ? await supabase
                      .from("skill_categories")
                      .update(payload)
                      .eq("id", catEditId)
                  : await supabase.from("skill_categories").insert(payload);

                if (res.error) {
                  setBanner({ kind: "error", text: res.error.message });
                } else {
                  setBanner({
                    kind: "success",
                    text: catEditId ? "Category updated." : "Category added.",
                  });
                  resetCategoryForm();
                  await reload();
                  await triggerRevalidate();
                }
                setBusy(false);
              }}
            >
              <Field label="Category Name">
                <TextInput
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g. Frontend, Backend, Database, Tools"
                  required
                />
              </Field>
              <Field label="Description (optional)">
                <TextArea
                  value={catDescription}
                  onChange={(e) => setCatDescription(e.target.value)}
                  rows={2}
                  className="min-h-[70px]"
                  placeholder="Short description shown on the public Skills page"
                />
              </Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Preset Icon">
                  <Select
                    value={catIcon}
                    onChange={(e) => {
                      setCatIcon(e.target.value);
                      if (e.target.value) setCatCustomIcon("");
                    }}
                  >
                    {SKILL_ICON_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Custom Emoji / Image URL">
                  <TextInput
                    value={catCustomIcon}
                    onChange={(e) => setCatCustomIcon(e.target.value)}
                    placeholder="⚡ or https://..."
                  />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Sort Order">
                  <TextInput
                    type="number"
                    value={catSortOrder}
                    onChange={(e) => setCatSortOrder(e.target.value)}
                  />
                </Field>
                <Field label="Public Visibility">
                  <label className="flex h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950">
                    <input
                      type="checkbox"
                      checked={catVisible}
                      onChange={(e) => setCatVisible(e.target.checked)}
                      className="h-4 w-4 accent-neutral-900 dark:accent-neutral-100"
                    />
                    <span>{catVisible ? "Visible" : "Hidden"}</span>
                  </label>
                </Field>
              </div>
              <div className="flex items-center gap-3 pt-1">
                <PrimaryButton type="submit" disabled={busy}>
                  {catEditId ? "Update Category" : "Add Category"}
                </PrimaryButton>
                {catEditId && (
                  <GhostButton type="button" onClick={resetCategoryForm}>
                    Cancel
                  </GhostButton>
                )}
              </div>
            </form>
          ) : (
            <form
              className="space-y-4"
              onSubmit={async (ev) => {
                ev.preventDefault();
                if (!effectiveSkillCategoryId) {
                  setBanner({
                    kind: "error",
                    text: "Create a skill category first before adding skills.",
                  });
                  return;
                }
                setBusy(true);
                setBanner(null);
                const iconVal = skillCustomIcon.trim() || skillIcon || null;
                const payload = {
                  category_id: effectiveSkillCategoryId,
                  name: skillName.trim(),
                  icon: iconVal,
                  proficiency: skillProficiency.trim() || null,
                  description: skillDescription.trim() || null,
                  url: skillUrl.trim() || null,
                  sort_order: Number.parseInt(skillSortOrder, 10) || 0,
                  is_visible: skillVisible,
                };
                const res = skillEditId
                  ? await supabase
                      .from("skills")
                      .update(payload)
                      .eq("id", skillEditId)
                  : await supabase.from("skills").insert(payload);

                if (res.error) {
                  setBanner({ kind: "error", text: res.error.message });
                } else {
                  setBanner({
                    kind: "success",
                    text: skillEditId ? "Skill updated." : "Skill added.",
                  });
                  resetSkillForm();
                  await reload();
                  await triggerRevalidate();
                }
                setBusy(false);
              }}
            >
              <Field label="Category">
                <Select
                  value={effectiveSkillCategoryId}
                  onChange={(e) => setSkillCategoryId(e.target.value)}
                  required
                >
                  {categories.length === 0 ? (
                    <option value="">No categories yet</option>
                  ) : (
                    categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))
                  )}
                </Select>
              </Field>
              <Field label="Skill Name">
                <TextInput
                  value={skillName}
                  onChange={(e) => setSkillName(e.target.value)}
                  placeholder="e.g. React, WordPress, MySQL"
                  required
                />
              </Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Preset Icon">
                  <Select
                    value={skillIcon}
                    onChange={(e) => {
                      setSkillIcon(e.target.value);
                      if (e.target.value) setSkillCustomIcon("");
                    }}
                  >
                    {SKILL_ICON_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Custom Emoji / Image URL">
                  <TextInput
                    value={skillCustomIcon}
                    onChange={(e) => setSkillCustomIcon(e.target.value)}
                    placeholder="Emoji or icon URL"
                  />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Proficiency (optional)">
                  <Select
                    value={skillProficiency}
                    onChange={(e) => setSkillProficiency(e.target.value)}
                  >
                    <option value="">None</option>
                    {SKILL_PROFICIENCY_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Sort Order">
                  <TextInput
                    type="number"
                    value={skillSortOrder}
                    onChange={(e) => setSkillSortOrder(e.target.value)}
                  />
                </Field>
              </div>
              <Field label="Description / Display Note (optional)">
                <TextInput
                  value={skillDescription}
                  onChange={(e) => setSkillDescription(e.target.value)}
                  placeholder="e.g. Custom themes, WooCommerce, Elementor"
                />
              </Field>
              <Field label="External URL (optional)">
                <TextInput
                  value={skillUrl}
                  onChange={(e) => setSkillUrl(e.target.value)}
                  placeholder="https://..."
                />
              </Field>
              <Field label="Public Visibility">
                <label className="flex h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950">
                  <input
                    type="checkbox"
                    checked={skillVisible}
                    onChange={(e) => setSkillVisible(e.target.checked)}
                    className="h-4 w-4 accent-neutral-900 dark:accent-neutral-100"
                  />
                  <span>{skillVisible ? "Visible on public Skills page" : "Hidden from public"}</span>
                </label>
              </Field>
              <div className="flex items-center gap-3 pt-1">
                <PrimaryButton
                  type="submit"
                  disabled={busy || categories.length === 0}
                >
                  {skillEditId ? "Update Skill" : "Add Skill"}
                </PrimaryButton>
                {skillEditId && (
                  <GhostButton type="button" onClick={resetSkillForm}>
                    Cancel
                  </GhostButton>
                )}
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
