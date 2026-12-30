"use client";

import { Check, Copy, Download, FileJson, Upload, X } from "lucide-react";
import { useState } from "react";
import { GhostButton, PrimaryButton, TextArea } from "@/app/components/forms/fields";

export type JsonImportMode = "merge" | "replace";

type JsonTransferControlsProps = {
  sectionName: string;
  fileSlug: string;
  getExportData: () => unknown;
  onImport: (parsed: unknown, mode: JsonImportMode) => Promise<void>;
  disabled?: boolean;
  defaultMode?: JsonImportMode;
};

export function JsonTransferControls({
  sectionName,
  fileSlug,
  getExportData,
  onImport,
  disabled = false,
  defaultMode = "replace",
}: JsonTransferControlsProps) {
  const [showExport, setShowExport] = useState(false);
  const [exportText, setExportText] = useState("");
  const [copied, setCopied] = useState(false);

  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState("");
  const [importMode, setImportMode] = useState<JsonImportMode>(defaultMode);
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const openExport = async () => {
    const json = JSON.stringify(getExportData(), null, 2);
    setExportText(json);
    setCopied(false);
    setShowExport(true);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(json);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // Clipboard may be blocked in some contexts; user can still click Copy JSON
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([exportText], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileSlug}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleApplyImport = async () => {
    setImportError(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(importText);
    } catch (err) {
      setImportError(
        err instanceof Error ? `Invalid JSON: ${err.message}` : "Invalid JSON format.",
      );
      return;
    }

    setImporting(true);
    try {
      await onImport(parsed, importMode);
      setShowImport(false);
      setImportText("");
      setImportError(null);
    } catch (err) {
      let msg = "Failed to import JSON.";
      if (err instanceof Error && err.message) {
        msg = err.message;
      } else if (typeof err === "object" && err !== null) {
        const rec = err as {
          message?: unknown;
          details?: unknown;
          hint?: unknown;
          code?: unknown;
        };
        const m = typeof rec.message === "string" ? rec.message.trim() : "";
        const h = typeof rec.hint === "string" ? rec.hint.trim() : "";
        const d = typeof rec.details === "string" ? rec.details.trim() : "";
        if (m) {
          msg = m;
          if (h) msg += ` (${h})`;
          else if (d && d !== m) msg += ` (${d})`;
        }
      }
      setImportError(msg);
    } finally {
      setImporting(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => void openExport()}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#DDD5C0] bg-[#F9F5E9] px-2.5 text-xs font-semibold text-neutral-800 transition-colors hover:bg-[#EFEADF] disabled:opacity-50"
        >
          <FileJson size={13} />
          Export JSON
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            setImportError(null);
            setImportMode(defaultMode);
            setShowImport(true);
          }}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#DDD5C0] bg-white px-2.5 text-xs font-semibold text-neutral-800 transition-colors hover:bg-[#EFEADF] disabled:opacity-50"
        >
          <Upload size={13} />
          Import JSON
        </button>
      </div>

      {/* Export JSON Modal */}
      {showExport && (
        <div className="print:hidden fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl border border-[#E5DEC9] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5DEC9] px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-neutral-900">
                  Export {sectionName} JSON
                </h3>
                <p className="text-xs text-neutral-500">
                  Copy this JSON to edit with ChatGPT/AI or as a backup, then re-import via Import JSON.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowExport(false)}
                className="rounded-lg p-1.5 text-neutral-500 hover:bg-[#EFEADF]"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-5">
              <pre className="max-h-[52vh] overflow-auto rounded-xl border border-[#E5DEC9] bg-[#F9F5E9] p-4 text-[11px] leading-relaxed text-neutral-800">
                {exportText}
              </pre>
            </div>
            <div className="flex flex-wrap justify-end gap-2 border-t border-[#E5DEC9] px-5 py-3">
              <GhostButton
                type="button"
                onClick={handleDownload}
                className="gap-1.5 text-xs"
              >
                <Download size={14} /> Download .json
              </GhostButton>
              <PrimaryButton
                type="button"
                onClick={() => void handleCopy()}
                className="gap-1.5 text-xs"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? "Copied!" : "Copy JSON"}
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}

      {/* Import JSON Modal */}
      {showImport && (
        <div className="print:hidden fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-[#E5DEC9] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5DEC9] px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-neutral-900">
                  Import {sectionName} JSON
                </h3>
                <p className="text-xs text-neutral-500">
                  Paste updated JSON or upload a .json file to update your {sectionName.toLowerCase()} right away.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImport(false)}
                className="rounded-lg p-1.5 text-neutral-500 hover:bg-[#EFEADF]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-auto p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <label className="flex cursor-pointer items-center gap-1.5 font-medium text-neutral-800">
                    <input
                      type="radio"
                      name={`import-mode-${fileSlug}`}
                      checked={importMode === "replace"}
                      onChange={() => setImportMode("replace")}
                      className="accent-neutral-900"
                    />
                    Replace all items
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5 font-medium text-neutral-800">
                    <input
                      type="radio"
                      name={`import-mode-${fileSlug}`}
                      checked={importMode === "merge"}
                      onChange={() => setImportMode("merge")}
                      className="accent-neutral-900"
                    />
                    Update / Add only
                  </label>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DDD5C0] bg-[#F9F5E9] px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-[#EFEADF]">
                  <Upload size={13} /> Upload .json file
                  <input
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const text = await file.text();
                      setImportText(text);
                      setImportError(null);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>

              <TextArea
                rows={12}
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  setImportError(null);
                }}
                placeholder='{ "items": [ ... ] }'
                className="font-mono text-xs"
              />

              {importError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {importError}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-[#E5DEC9] px-5 py-3">
              <GhostButton
                type="button"
                disabled={importing}
                onClick={() => setShowImport(false)}
                className="text-xs"
              >
                Cancel
              </GhostButton>
              <PrimaryButton
                type="button"
                disabled={importing || !importText.trim()}
                onClick={() => void handleApplyImport()}
                className="text-xs"
              >
                {importing ? "Importing..." : "Apply JSON"}
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** Utility: extract array of items from either `{ items: [...] }` or a raw `[...]` JSON payload. */
export function extractJsonItems(parsed: unknown): Record<string, unknown>[] {
  const arr = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === "object" && Array.isArray((parsed as { items?: unknown }).items)
      ? (parsed as { items: unknown[] }).items
      : null;

  if (!arr) {
    throw new Error('JSON must contain an "items" array (or be a JSON array).');
  }

  return arr.map((entry, idx) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new Error(`Item #${idx + 1} must be a JSON object.`);
    }
    return entry as Record<string, unknown>;
  });
}

export function normalizeStringList(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val
      .map((v) => String(v ?? "").trim())
      .filter(Boolean);
  }
  if (typeof val === "string") {
    return val
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
}

export function asOptionalText(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  return s ? s : null;
}

export function asUuidOrNull(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const s = val.trim();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)
    ? s
    : null;
}
