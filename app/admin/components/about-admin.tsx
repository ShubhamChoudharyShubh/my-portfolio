"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { Eye, EyeOff, Link2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  DangerButton,
  Field,
  GhostButton,
  PrimaryButton,
  TextArea,
  TextInput,
} from "@/app/components/forms/fields";
import type { AboutRow, ProfileRow } from "@/lib/types/portfolio";

type AboutAdminProps = {
  supabase: SupabaseClient;
  profiles: ProfileRow[];
  aboutVersions: AboutRow[];
  busy: boolean;
  setBusy: (v: boolean) => void;
  setBanner: (b: { kind: "success" | "error"; text: string } | null) => void;
  reload: () => Promise<void>;
  triggerRevalidate: () => Promise<void>;
};

export function AboutAdmin({
  supabase,
  profiles,
  aboutVersions,
  busy,
  setBusy,
  setBanner,
  reload,
  triggerRevalidate,
}: AboutAdminProps) {
  const currentProfile = profiles[0] ?? null;

  // Profile fields (Name & Image URL only — Bio removed)
  const [profileName, setProfileName] = useState(currentProfile?.name ?? "");
  const [profileImageUrl, setProfileImageUrl] = useState(
    currentProfile?.image_url ?? "",
  );
  const [profileDirty, setProfileDirty] = useState(false);

  useEffect(() => {
    if (profileDirty) return;
    setProfileName(currentProfile?.name ?? "");
    setProfileImageUrl(currentProfile?.image_url ?? "");
  }, [currentProfile, profileDirty]);

  // About version editor fields
  const [editId, setEditId] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(aboutVersions.length === 0);
  const descRef = useRef<HTMLTextAreaElement>(null);

  const resetVersionForm = () => {
    setEditId(null);
    setLabel("");
    setTitle("");
    setDescription("");
    setIsActive(aboutVersions.length === 0);
  };

  const insertLink = () => {
    const textarea = descRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selectedText = text.substring(start, end);
    const url = window.prompt("Enter URL:", "https://");
    if (!url) return;
    const linkHtml = `<a href="${url}">${selectedText || "link"}</a>`;
    const nextText = text.substring(0, start) + linkHtml + text.substring(end);
    setDescription(nextText);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + linkHtml.length, start + linkHtml.length);
    }, 0);
  };

  const handleSaveProfile = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!profileName.trim()) {
      setBanner({ kind: "error", text: "Name is required." });
      return;
    }

    setBusy(true);
    setBanner(null);

    const payload = {
      name: profileName.trim(),
      image_url: profileImageUrl.trim() || null,
    };

    const res = currentProfile
      ? await supabase.from("profiles").update(payload).eq("id", currentProfile.id)
      : await supabase.from("profiles").insert(payload);

    if (res.error) {
      setBanner({ kind: "error", text: res.error.message });
    } else {
      setProfileDirty(false);
      setBanner({ kind: "success", text: "Profile details saved." });
      await reload();
      await triggerRevalidate();
    }
    setBusy(false);
  };

  const formatMigrationHint = (msg: string) => {
    const lower = msg.toLowerCase();
    if (
      lower.includes("is_active") ||
      lower.includes("label") ||
      lower.includes("title")
    ) {
      return `${msg} (Run supabase/migrations/20261230040000_about_versions.sql in Supabase SQL Editor first.)`;
    }
    return msg;
  };

  const handleSaveVersion = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!description.trim()) {
      setBanner({ kind: "error", text: "Description is required." });
      return;
    }

    setBusy(true);
    setBanner(null);

    try {
      // If setting this version active, hide all other versions first
      // (also enforced atomically by the DB trigger once migration is run).
      if (isActive) {
        const hideQuery = editId
          ? supabase.from("about").update({ is_active: false }).neq("id", editId)
          : supabase.from("about").update({ is_active: false }).eq("is_active", true);
        const { error: hideErr } = await hideQuery;
        if (hideErr) throw hideErr;
      }

      const payload = {
        label: label.trim() || null,
        title: title.trim() || null,
        description: description.trim(),
        is_active: isActive,
      };

      const res = editId
        ? await supabase.from("about").update(payload).eq("id", editId)
        : await supabase.from("about").insert(payload);

      if (res.error) throw res.error;

      setBanner({
        kind: "success",
        text: editId ? "About version updated." : "About version saved.",
      });
      resetVersionForm();
      await reload();
      await triggerRevalidate();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save version.";
      setBanner({ kind: "error", text: formatMigrationHint(msg) });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleActive = async (row: AboutRow) => {
    setBusy(true);
    setBanner(null);

    try {
      const makeActive = !row.is_active;

      if (makeActive) {
        // Hide all others so only ONE version is visible on the public site
        const { error: hideErr } = await supabase
          .from("about")
          .update({ is_active: false })
          .neq("id", row.id);
        if (hideErr) throw hideErr;
      }

      const { error } = await supabase
        .from("about")
        .update({ is_active: makeActive })
        .eq("id", row.id);
      if (error) throw error;

      setBanner({
        kind: "success",
        text: makeActive
          ? "Version is now shown on your public Home page (all others hidden)."
          : "Version hidden from public Home page.",
      });
      await reload();
      await triggerRevalidate();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to update visibility.";
      setBanner({ kind: "error", text: formatMigrationHint(msg) });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteVersion = async (row: AboutRow) => {
    if (!window.confirm("Delete this About version?")) return;
    setBusy(true);
    setBanner(null);
    const { error } = await supabase.from("about").delete().eq("id", row.id);
    if (error) {
      setBanner({ kind: "error", text: error.message });
    } else {
      if (editId === row.id) resetVersionForm();
      setBanner({ kind: "success", text: "About version deleted." });
      await reload();
      await triggerRevalidate();
    }
    setBusy(false);
  };

  const startEditVersion = (row: AboutRow) => {
    setEditId(row.id);
    setLabel(row.label ?? "");
    setTitle(row.title ?? "");
    setDescription(row.description);
    setIsActive(Boolean(row.is_active));
  };

  return (
    <div className="space-y-6">
      {/* Top Card: Profile Core Details (Name & Image URL — no Bio field) */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/50 sm:p-6">
        <div className="mb-4">
          <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
            Profile Details
          </h2>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Update your public name and profile image URL used on the Home page.
          </p>
        </div>

        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 items-end gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto]">
          <Field label="Name">
            <TextInput
              value={profileName}
              onChange={(e) => {
                setProfileName(e.target.value);
                setProfileDirty(true);
              }}
              placeholder="Shubham Choudhary"
              required
            />
          </Field>

          <Field label="Image URL (optional)">
            <div className="flex items-center gap-2.5">
              {profileImageUrl.trim() ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profileImageUrl.trim()}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 shrink-0 rounded-lg border border-neutral-200 object-cover dark:border-neutral-700"
                />
              ) : null}
              <TextInput
                value={profileImageUrl}
                onChange={(e) => {
                  setProfileImageUrl(e.target.value);
                  setProfileDirty(true);
                }}
                placeholder="/shubham.png or https://..."
              />
            </div>
          </Field>

          <div className="flex items-center gap-2">
            <PrimaryButton type="submit" disabled={busy} className="h-[38px] whitespace-nowrap">
              Save Profile
            </PrimaryButton>
          </div>
        </form>
      </section>

      {/* Bottom Split: Saved About Versions (Title + Description, single active at a time) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        {/* Left: Saved Versions List */}
        <div className="order-2 lg:order-1 lg:max-h-[calc(100vh-14rem)] lg:overflow-y-auto lg:pr-1">
          <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/50 sm:p-6">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
                About Versions
              </h2>
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                Save different Title & Description versions for each role. Only one version is visible at a time—showing one automatically hides the others.
              </p>
            </div>

            {aboutVersions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-neutral-300 px-4 py-8 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
                No About versions yet. Create one using the form.
              </div>
            ) : (
              <div className="space-y-3">
                {aboutVersions.map((row) => {
                  const active = Boolean(row.is_active);
                  return (
                    <div
                      key={row.id}
                      className={`rounded-xl border p-4 transition-colors ${
                        active
                          ? "border-emerald-300 bg-emerald-50/30 dark:border-emerald-800/80 dark:bg-emerald-950/20"
                          : "border-dashed border-neutral-300 bg-neutral-50/60 opacity-85 dark:border-neutral-700 dark:bg-neutral-900/40"
                      }`}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
                              {row.label?.trim() || row.title?.trim() || "Untitled Version"}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                active
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200"
                                  : "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                              }`}
                            >
                              {active ? "Active (Visible)" : "Hidden"}
                            </span>
                          </div>

                          {row.title ? (
                            <p className="text-xs font-medium text-neutral-800 dark:text-neutral-200">
                              {row.title}
                            </p>
                          ) : null}

                          <p className="line-clamp-4 whitespace-pre-wrap text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                            {row.description}
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleToggleActive(row)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                              active
                                ? "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                                : "border-neutral-900 bg-neutral-900 text-white hover:bg-neutral-800 dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
                            }`}
                          >
                            {active ? <EyeOff size={13} /> : <Eye size={13} />}
                            {active ? "Hide" : "Show"}
                          </button>
                          <GhostButton
                            type="button"
                            disabled={busy}
                            className="px-2.5 py-1.5 text-xs"
                            onClick={() => startEditVersion(row)}
                          >
                            Edit
                          </GhostButton>
                          <DangerButton
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDeleteVersion(row)}
                          >
                            Delete
                          </DangerButton>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right: Add / Edit Version Form */}
        <div className="order-1 lg:order-2 lg:sticky lg:top-0 lg:max-h-[calc(100vh-14rem)] lg:overflow-y-auto lg:pr-1">
          <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/50 sm:p-6">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
                {editId ? "Edit About Version" : "Add About Version"}
              </h2>
              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                Switch versions anytime before applying for a specific role.
              </p>
            </div>

            <form className="space-y-4" onSubmit={handleSaveVersion}>
              <Field label="Version Name (optional)">
                <TextInput
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="e.g. WordPress Role, Full Stack, SEO"
                />
              </Field>

              <Field label="Title">
                <TextInput
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Freelance WordPress & Web Developer"
                />
              </Field>

              <Field
                label="Description"
                onAction={{
                  icon: Link2,
                  label: "Link",
                  onClick: insertLink,
                }}
              >
                <TextArea
                  ref={descRef}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  rows={6}
                  placeholder="Write your About description for this role..."
                />
              </Field>

              <Field label="Public Visibility">
                <label className="flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs text-neutral-700 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 shrink-0 accent-neutral-900 dark:accent-neutral-100"
                  />
                  <span>
                    {isActive
                      ? "Show on Home page (automatically hides other versions)"
                      : "Keep hidden as a saved draft version"}
                  </span>
                </label>
              </Field>

              <div className="flex flex-wrap gap-2 pt-1">
                <PrimaryButton type="submit" disabled={busy}>
                  {editId ? "Update Version" : "Save Version"}
                </PrimaryButton>
                {editId && (
                  <GhostButton
                    type="button"
                    disabled={busy}
                    onClick={resetVersionForm}
                  >
                    Cancel
                  </GhostButton>
                )}
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
