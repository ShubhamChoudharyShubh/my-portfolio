"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { Eye, EyeOff, Image as ImageIcon, Link2, Trash2, Upload } from "lucide-react";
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
import {
  asOptionalText,
  asUuidOrNull,
  extractJsonItems,
  JsonTransferControls,
  type JsonImportMode,
} from "./json-transfer";

const PROFILE_BUCKET = "portfolio";
const PROFILE_FOLDER = "profile";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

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

function getErrorMessage(err: unknown, fallback: string): string {
  if (!err) return fallback;
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "object") {
    const rec = err as {
      message?: unknown;
      details?: unknown;
      hint?: unknown;
      code?: unknown;
    };
    const msg = typeof rec.message === "string" ? rec.message.trim() : "";
    const hint = typeof rec.hint === "string" ? rec.hint.trim() : "";
    const code = typeof rec.code === "string" ? rec.code.trim() : "";
    if (msg) {
      if (
        code === "42703" ||
        code === "PGRST204" ||
        msg.toLowerCase().includes("is_active") ||
        msg.toLowerCase().includes("label") ||
        msg.toLowerCase().includes("title")
      ) {
        return `${msg} — Please run supabase/migrations/20261230040000_about_versions.sql in Supabase SQL Editor.`;
      }
      if (msg.toLowerCase().includes("row-level security")) {
        return `${msg} — Confirm your account has role="admin" in Supabase Auth app_metadata and run the latest SQL migration.`;
      }
      return hint ? `${msg} (${hint})` : msg;
    }
  }
  return fallback;
}

/**
 * Extracts the storage object path inside the `portfolio` bucket if `url`
 * points to a public object in that bucket; otherwise returns null.
 */
function extractPortfolioStoragePath(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  const marker = `/storage/v1/object/public/${PROFILE_BUCKET}/`;
  const idx = trimmed.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = trimmed.slice(idx + marker.length).split("?")[0];
  try {
    const decoded = decodeURIComponent(rawPath);
    return decoded || null;
  } catch {
    return rawPath || null;
  }
}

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

  // Profile fields (Name + Image preview/upload/URL — Bio removed)
  const [profileName, setProfileName] = useState(currentProfile?.name ?? "");
  const [profileImageUrl, setProfileImageUrl] = useState(
    currentProfile?.image_url ?? "",
  );
  const [profileDirty, setProfileDirty] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreviewError, setImagePreviewError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profileDirty) return;
    setProfileName(currentProfile?.name ?? "");
    setProfileImageUrl(currentProfile?.image_url ?? "");
    setImagePreviewError(false);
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

  const deleteOldStorageImage = async (oldUrl: string | null | undefined, nextUrl: string | null) => {
    const oldPath = extractPortfolioStoragePath(oldUrl);
    if (!oldPath) return;
    const nextPath = extractPortfolioStoragePath(nextUrl);
    if (nextPath && oldPath === nextPath) return;
    await supabase.storage.from(PROFILE_BUCKET).remove([oldPath]);
  };

  const handleUploadProfileImage = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    // Reset input so selecting the same file again still triggers onChange
    ev.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setBanner({ kind: "error", text: "Please select a valid image file (JPG, PNG, WebP, or GIF)." });
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setBanner({ kind: "error", text: "Image must be 5 MB or smaller." });
      return;
    }

    setUploadingImage(true);
    setBusy(true);
    setBanner(null);

    try {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const filePath = `${PROFILE_FOLDER}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from(PROFILE_BUCKET)
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        });

      if (uploadError) {
        const msg = getErrorMessage(uploadError, "Image upload failed.");
        if (msg.toLowerCase().includes("bucket")) {
          throw new Error(
            `${msg} — Please run supabase/migrations/20261230040000_about_versions.sql in Supabase SQL Editor to create the "${PROFILE_BUCKET}" storage bucket.`,
          );
        }
        throw uploadError;
      }

      const { data: pubData } = supabase.storage
        .from(PROFILE_BUCKET)
        .getPublicUrl(filePath);
      const newPublicUrl = pubData.publicUrl;

      const previousUrl = currentProfile?.image_url ?? null;

      // Save immediately if a profile row already exists so storage & DB stay in sync
      if (currentProfile) {
        const { data: updated, error: updateErr } = await supabase
          .from("profiles")
          .update({
            name: profileName.trim() || currentProfile.name,
            image_url: newPublicUrl,
          })
          .eq("id", currentProfile.id)
          .select("id");

        if (updateErr) {
          // Clean up freshly uploaded file if DB update fails
          await supabase.storage.from(PROFILE_BUCKET).remove([filePath]);
          throw updateErr;
        }
        if (!updated || updated.length === 0) {
          await supabase.storage.from(PROFILE_BUCKET).remove([filePath]);
          throw new Error("Profile update was blocked. Check admin RLS permissions in Supabase.");
        }

        // Delete old uploaded file from Supabase Storage after DB update succeeds
        await deleteOldStorageImage(previousUrl, newPublicUrl);
        setProfileImageUrl(newPublicUrl);
        setImagePreviewError(false);
        setProfileDirty(false);
        setBanner({
          kind: "success",
          text: "Profile image updated and previous uploaded image removed.",
        });
        await reload();
        await triggerRevalidate();
      } else {
        setProfileImageUrl(newPublicUrl);
        setImagePreviewError(false);
        setProfileDirty(true);
        setBanner({
          kind: "success",
          text: "Image uploaded. Enter your Name and click Save Profile.",
        });
      }
    } catch (err) {
      setBanner({
        kind: "error",
        text: getErrorMessage(err, "Failed to upload profile image."),
      });
    } finally {
      setUploadingImage(false);
      setBusy(false);
    }
  };

  const handleSaveProfile = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!profileName.trim()) {
      setBanner({ kind: "error", text: "Name is required." });
      return;
    }

    setBusy(true);
    setBanner(null);

    const previousUrl = currentProfile?.image_url ?? null;
    const nextUrl = profileImageUrl.trim() || null;

    const payload = {
      name: profileName.trim(),
      image_url: nextUrl,
    };

    try {
      const res = currentProfile
        ? await supabase
            .from("profiles")
            .update(payload)
            .eq("id", currentProfile.id)
            .select("id")
        : await supabase.from("profiles").insert(payload).select("id");

      if (res.error) throw res.error;
      if (!res.data || res.data.length === 0) {
        throw new Error("Could not save profile. Check admin permissions in Supabase.");
      }

      // If previous image was stored in our Supabase bucket and changed/cleared, delete it
      if (previousUrl && previousUrl !== nextUrl) {
        await deleteOldStorageImage(previousUrl, nextUrl);
      }

      setProfileDirty(false);
      setBanner({ kind: "success", text: "Profile details saved." });
      await reload();
      await triggerRevalidate();
    } catch (err) {
      setBanner({
        kind: "error",
        text: getErrorMessage(err, "Failed to save profile details."),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveImage = () => {
    setProfileImageUrl("");
    setImagePreviewError(false);
    setProfileDirty(true);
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
        ? await supabase.from("about").update(payload).eq("id", editId).select("id")
        : await supabase.from("about").insert(payload).select("id");

      if (res.error) throw res.error;
      if (!res.data || res.data.length === 0) {
        throw new Error("Version save was blocked. Confirm your account has admin role and run the About SQL migration.");
      }

      setBanner({
        kind: "success",
        text: editId ? "About version updated." : "About version saved.",
      });
      resetVersionForm();
      await reload();
      await triggerRevalidate();
    } catch (err) {
      setBanner({
        kind: "error",
        text: getErrorMessage(err, "Failed to save version."),
      });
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
        const { error: hideErr } = await supabase
          .from("about")
          .update({ is_active: false })
          .neq("id", row.id);
        if (hideErr) throw hideErr;
      }

      const { data, error } = await supabase
        .from("about")
        .update({ is_active: makeActive })
        .eq("id", row.id)
        .select("id");
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error("Visibility update was blocked. Confirm your account has admin role and run the About SQL migration.");
      }

      setBanner({
        kind: "success",
        text: makeActive
          ? "Version is now shown on your public Home page (all others hidden)."
          : "Version hidden from public Home page.",
      });
      await reload();
      await triggerRevalidate();
    } catch (err) {
      setBanner({
        kind: "error",
        text: getErrorMessage(err, "Failed to update visibility."),
      });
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
      setBanner({ kind: "error", text: getErrorMessage(error, "Failed to delete version.") });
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

  const previewUrl = profileImageUrl.trim();
  const isUploadedInStorage = Boolean(extractPortfolioStoragePath(previewUrl));

  return (
    <div className="space-y-6">
      {/* Top Card: Profile Core Details (Name + Image Preview/Upload/URL — no Bio field) */}
      <section className="rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-xl font-bold tracking-tight text-neutral-900">
            Profile Details
          </h2>
          <p className="mt-1 text-sm text-neutral-500">
            View or replace your profile photo (upload a new image or paste a URL). Uploading or changing an uploaded photo automatically deletes the old file from storage.
          </p>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-5">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            {/* Current Image Preview */}
            <div className="flex shrink-0 flex-col items-start gap-2">
              <div
                className={`relative flex h-24 w-24 items-center justify-center overflow-hidden ${
                  previewUrl && !imagePreviewError
                    ? "bg-transparent border-0"
                    : "rounded-2xl border border-dashed border-[#DDD5C0] bg-[#F9F5E9]"
                }`}
              >
                {previewUrl && !imagePreviewError ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt={profileName || "Profile image"}
                    referrerPolicy="no-referrer"
                    onError={() => setImagePreviewError(true)}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1 px-2 text-center text-neutral-400">
                    <ImageIcon size={22} />
                    <span className="text-[10px] font-medium">
                      {imagePreviewError ? "Broken URL" : "No image"}
                    </span>
                  </div>
                )}
              </div>
              {isUploadedInStorage && (
                <span className="text-[10px] font-medium text-neutral-500">
                  Stored in Supabase
                </span>
              )}
            </div>

            {/* Name + Image URL + Upload Controls */}
            <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-2">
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
                <TextInput
                  value={profileImageUrl}
                  onChange={(e) => {
                    setProfileImageUrl(e.target.value);
                    setImagePreviewError(false);
                    setProfileDirty(true);
                  }}
                  placeholder="/ShubhamChoudharyy.jpg or https://..."
                />
              </Field>

              <div className="flex flex-wrap items-center gap-2 md:col-span-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(e) => void handleUploadProfileImage(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={busy || uploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-[38px] items-center gap-2 rounded-lg border border-[#DDD5C0] bg-[#F9F5E9] px-3.5 text-xs font-semibold text-neutral-800 transition-colors hover:bg-[#EFEADF] disabled:opacity-50"
                >
                  <Upload size={14} />
                  {uploadingImage ? "Uploading..." : previewUrl ? "Replace Image" : "Upload Image"}
                </button>

                {previewUrl && (
                  <button
                    type="button"
                    disabled={busy || uploadingImage}
                    onClick={handleRemoveImage}
                    className="inline-flex h-[38px] items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 size={14} />
                    Remove Image
                  </button>
                )}

                <PrimaryButton
                  type="submit"
                  disabled={busy || uploadingImage}
                  className="h-[38px] whitespace-nowrap sm:ml-auto"
                >
                  Save Profile
                </PrimaryButton>
              </div>
            </div>
          </div>
        </form>
      </section>

      {/* Bottom Split: Saved About Versions (Title + Description, single active at a time) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        {/* Left: Saved Versions List */}
        <div className="order-2 lg:order-1 lg:max-h-[calc(100vh-14rem)] lg:overflow-y-auto lg:pr-1">
          <section className="space-y-4 rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-neutral-900">
                  About Versions
                </h2>
                <p className="mt-1 text-sm text-neutral-500">
                  Save different Title & Description versions for each role. Only one version is visible at a time—showing one automatically hides the others.
                </p>
              </div>
              <JsonTransferControls
                sectionName="About Versions"
                fileSlug="about-versions"
                disabled={busy}
                getExportData={() => ({
                  section: "about",
                  _instructions:
                    "Edit, add, remove, or reorder entries in items[]. Each entry needs description (required). Optional: id, label, title, is_active (boolean — only ONE item should be true). Return valid JSON only.",
                  items: aboutVersions.map((v) => ({
                    id: v.id,
                    label: v.label ?? "",
                    title: v.title ?? "",
                    description: v.description,
                    is_active: Boolean(v.is_active),
                  })),
                })}
                onImport={async (parsed, mode: JsonImportMode) => {
                  const items = extractJsonItems(parsed);
                  if (items.length === 0 && mode === "replace") {
                    throw new Error("items[] cannot be empty when replacing all About versions.");
                  }
                  const normalized = items.map((item, idx) => {
                    const desc = asOptionalText(item.description);
                    if (!desc) {
                      throw new Error(`Item #${idx + 1} is missing a required "description".`);
                    }
                    return {
                      id: asUuidOrNull(item.id),
                      label: asOptionalText(item.label),
                      title: asOptionalText(item.title),
                      description: desc,
                      is_active: Boolean(item.is_active),
                    };
                  });

                  // Ensure at most one item is active
                  let seenActive = false;
                  const cleanRows = normalized.map((row) => {
                    if (row.is_active) {
                      if (seenActive) return { ...row, is_active: false };
                      seenActive = true;
                    }
                    return row;
                  });

                  setBusy(true);
                  setBanner(null);
                  try {
                    if (mode === "replace") {
                      const oldIds = aboutVersions.map((r) => r.id);
                      const hasNewActive = cleanRows.some((r) => r.is_active);
                      if (hasNewActive) {
                        await supabase
                          .from("about")
                          .update({ is_active: false })
                          .eq("is_active", true);
                      }
                      const { data: inserted, error: insErr } = await supabase
                        .from("about")
                        .insert(
                          cleanRows.map(({ label: l, title: t, description: d, is_active: a }) => ({
                            label: l,
                            title: t,
                            description: d,
                            is_active: a,
                          })),
                        )
                        .select("id");
                      if (insErr) throw insErr;
                      if (!inserted || inserted.length === 0) {
                        throw new Error("Could not insert About versions. Check admin RLS permissions.");
                      }
                      if (oldIds.length > 0) {
                        const { error: delErr } = await supabase
                          .from("about")
                          .delete()
                          .in("id", oldIds);
                        if (delErr) throw delErr;
                      }
                    } else {
                      const existingIds = new Set(aboutVersions.map((r) => r.id));
                      const hasNewActive = cleanRows.some((r) => r.is_active);
                      if (hasNewActive) {
                        const { error: hideErr } = await supabase
                          .from("about")
                          .update({ is_active: false })
                          .eq("is_active", true);
                        if (hideErr) throw hideErr;
                      }
                      for (const row of cleanRows) {
                        const payload = {
                          label: row.label,
                          title: row.title,
                          description: row.description,
                          is_active: row.is_active,
                        };
                        if (row.id && existingIds.has(row.id)) {
                          const { error } = await supabase.from("about").update(payload).eq("id", row.id);
                          if (error) throw error;
                        } else {
                          const { error } = await supabase.from("about").insert(payload);
                          if (error) throw error;
                        }
                      }
                    }
                    setBanner({
                      kind: "success",
                      text: `Imported ${cleanRows.length} About version${cleanRows.length === 1 ? "" : "s"}.`,
                    });
                    resetVersionForm();
                    await reload();
                    await triggerRevalidate();
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </div>

            {aboutVersions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#DDD5C0] px-4 py-8 text-center text-sm text-neutral-500">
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
                          ? "border-emerald-300 bg-emerald-50/40"
                          : "border-dashed border-[#DDD5C0] bg-[#F9F5E9]/60 opacity-85"
                      }`}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-neutral-900">
                              {row.label?.trim() || row.title?.trim() || "Untitled Version"}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                active
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-neutral-200 text-neutral-700"
                              }`}
                            >
                              {active ? "Active (Visible)" : "Hidden"}
                            </span>
                          </div>

                          {row.title ? (
                            <p className="text-xs font-medium text-neutral-800">
                              {row.title}
                            </p>
                          ) : null}

                          <p className="line-clamp-4 whitespace-pre-wrap text-xs leading-relaxed text-neutral-600">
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
                                ? "border-[#DDD5C0] bg-white text-neutral-700 hover:bg-[#EFEADF]"
                                : "border-neutral-900 bg-neutral-900 text-white hover:bg-neutral-800"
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
          <section className="space-y-4 rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-sm sm:p-6">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-neutral-900">
                {editId ? "Edit About Version" : "Add About Version"}
              </h2>
              <p className="mt-0.5 text-xs text-neutral-500">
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
                <label className="flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-[#DDD5C0] bg-white px-3 py-2 text-xs text-neutral-700">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 shrink-0 accent-neutral-900"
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
