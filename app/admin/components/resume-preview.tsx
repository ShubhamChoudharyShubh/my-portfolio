"use client";

import { renderFormattedText, sanitizeUrl } from "@/lib/resume/links";
import type { ResumeFull, ResumeSectionWithItems } from "@/lib/types/portfolio";

export function ResumePreview({ resume }: { resume: ResumeFull }) {
  const visibleLinks = resume.links.filter(
    (l) => l.is_visible && l.label.trim() && sanitizeUrl(l.url),
  );
  const contactParts = [resume.email, resume.phone, resume.location]
    .map((p) => p?.trim())
    .filter(Boolean) as string[];

  const visibleSections = resume.sections.filter((s) => {
    if (!s.is_visible) return false;
    if (s.section_type === "summary") {
      return resume.summary_visible && Boolean(resume.summary?.trim());
    }
    return s.items.some((item) => item.is_visible);
  });

  const renderSection = (section: ResumeSectionWithItems) => {
    const visibleItems = section.items.filter((i) => i.is_visible);

    if (section.section_type === "summary") {
      if (!resume.summary_visible || !resume.summary?.trim()) return null;
      return (
        <div key={section.id} className="mb-3 resume-break-inside-avoid">
          <h2 className="border-b border-black pb-[2px] text-[12px] font-bold uppercase tracking-[0.04em] text-black">
            {section.title || "SUMMARY"}
          </h2>
          <p className="mt-1.5 text-[11px] leading-[1.45] text-black whitespace-pre-wrap">
            {renderFormattedText(resume.summary, "underline decoration-neutral-600 underline-offset-[2px] text-black")}
          </p>
        </div>
      );
    }

    if (section.section_type === "skills") {
      return (
        <div key={section.id} className="mb-3 resume-break-inside-avoid">
          <h2 className="border-b border-black pb-[2px] text-[12px] font-bold uppercase tracking-[0.04em] text-black">
            {section.title || "SKILLS"}
          </h2>
          <ul className="mt-1.5 list-disc space-y-[3px] pl-5 text-[11px] leading-[1.4] text-black">
            {visibleItems.map((item) => {
              const skillText =
                item.tags.length > 0
                  ? item.tags.join(", ")
                  : item.body || item.subtitle || "";
              return (
                <li key={item.id}>
                  <span className="font-bold">{item.title}</span>
                  {skillText ? (
                    <>
                      :{" "}
                      {renderFormattedText(
                        skillText,
                        "underline decoration-neutral-600 underline-offset-[2px] text-black",
                      )}
                    </>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      );
    }

    if (section.section_type === "education") {
      return (
        <div key={section.id} className="mb-3 resume-break-inside-avoid">
          <h2 className="border-b border-black pb-[2px] text-[12px] font-bold uppercase tracking-[0.04em] text-black">
            {section.title || "EDUCATION"}
          </h2>
          <div className="mt-1.5 space-y-2">
            {visibleItems.map((item) => {
              const primaryHref = sanitizeUrl(item.url);
              return (
                <div key={item.id} className="text-[11px] leading-[1.4] text-black">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="font-bold">
                      {item.title}
                      {primaryHref ? (
                        <>
                          {" "}
                          (
                          <a
                            href={primaryHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline decoration-neutral-600 underline-offset-[2px]"
                          >
                            {item.url_label?.trim() || "Link"}
                          </a>
                          )
                        </>
                      ) : null}
                    </span>
                    {item.date_label ? (
                      <span className="shrink-0 text-[10.5px] text-black">
                        {item.date_label}
                      </span>
                    ) : null}
                  </div>
                  {(item.subtitle || item.meta_left) ? (
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span>
                        {renderFormattedText(
                          item.subtitle,
                          "underline decoration-neutral-600 underline-offset-[2px] text-black",
                        )}
                        {item.subtitle && item.meta_left ? " " : ""}
                        {item.meta_left ? (
                          <span className="font-medium">{item.meta_left}</span>
                        ) : null}
                      </span>
                      {item.location ? (
                        <span className="text-[10.5px] text-neutral-800">
                          {item.location}
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                  {item.bullets.length > 0 && (
                    <ul className="mt-0.5 list-disc space-y-[2px] pl-5">
                      {item.bullets.map((b) => (
                        <li key={b.id}>
                          {renderFormattedText(
                            b.text,
                            "underline decoration-neutral-600 underline-offset-[2px] text-black",
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (section.section_type === "achievements") {
      return (
        <div key={section.id} className="mb-3 resume-break-inside-avoid">
          <h2 className="border-b border-black pb-[2px] text-[12px] font-bold uppercase tracking-[0.04em] text-black">
            {section.title || "ACHIEVEMENTS"}
          </h2>
          <ul className="mt-1.5 list-disc space-y-[3px] pl-5 text-[11px] leading-[1.4] text-black">
            {visibleItems.map((item) => {
              const primaryHref = sanitizeUrl(item.url);
              return (
                <li key={item.id}>
                  {item.title ? (
                    <span className="font-semibold">
                      {renderFormattedText(
                        item.title,
                        "underline decoration-neutral-600 underline-offset-[2px] text-black",
                      )}
                      {item.subtitle || item.body ? ": " : ""}
                    </span>
                  ) : null}
                  {item.subtitle
                    ? renderFormattedText(
                        item.subtitle,
                        "underline decoration-neutral-600 underline-offset-[2px] text-black",
                      )
                    : null}
                  {item.body
                    ? renderFormattedText(
                        item.body,
                        "underline decoration-neutral-600 underline-offset-[2px] text-black",
                      )
                    : null}
                  {primaryHref ? (
                    <>
                      {" "}
                      (
                      <a
                        href={primaryHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline decoration-neutral-600 underline-offset-[2px]"
                      >
                        {item.url_label?.trim() || "Link"}
                      </a>
                      )
                    </>
                  ) : null}
                  {item.date_label ? (
                    <span className="ml-2 text-[10.5px] text-neutral-700">
                      ({item.date_label})
                    </span>
                  ) : null}
                  {item.bullets.length > 0 && (
                    <ul className="mt-0.5 list-[circle] space-y-[2px] pl-5">
                      {item.bullets.map((b) => (
                        <li key={b.id}>
                          {renderFormattedText(
                            b.text,
                            "underline decoration-neutral-600 underline-offset-[2px] text-black",
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      );
    }

    // projects, experience, custom
    return (
      <div key={section.id} className="mb-3">
        <h2 className="border-b border-black pb-[2px] text-[12px] font-bold uppercase tracking-[0.04em] text-black">
          {section.title}
        </h2>
        <div className="mt-1.5 space-y-2.5">
          {visibleItems.map((item) => {
            const primaryHref = sanitizeUrl(item.url);
            const secondaryHref = sanitizeUrl(item.secondary_url);
            const isProject = section.section_type === "projects";

            return (
              <div
                key={item.id}
                className="text-[11px] leading-[1.4] text-black resume-break-inside-avoid"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <div className="min-w-0">
                    <span className="font-bold">
                      {item.title}
                      {primaryHref ? (
                        <>
                          {" "}
                          (
                          <a
                            href={primaryHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline decoration-neutral-600 underline-offset-[2px]"
                          >
                            {item.url_label?.trim() || "Live"}
                          </a>
                          )
                        </>
                      ) : null}
                      {secondaryHref ? (
                        <>
                          {" "}
                          (
                          <a
                            href={secondaryHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline decoration-neutral-600 underline-offset-[2px]"
                          >
                            {item.secondary_url_label?.trim() || "Github"}
                          </a>
                          )
                        </>
                      ) : null}
                      {item.subtitle && !isProject ? (
                        <span className="font-semibold"> — {item.subtitle}</span>
                      ) : null}
                      {isProject && (primaryHref || secondaryHref) ? ":" : ""}
                    </span>
                  </div>
                  {item.date_label ? (
                    <span className="shrink-0 text-[10.5px] text-black">
                      {item.date_label}
                    </span>
                  ) : null}
                </div>

                {isProject && item.subtitle ? (
                  <p className="text-[10.5px] italic text-neutral-800">
                    {renderFormattedText(
                      item.subtitle,
                      "underline decoration-neutral-600 underline-offset-[2px] text-black",
                    )}
                  </p>
                ) : null}

                {item.location ? (
                  <p className="text-[10.5px] text-neutral-700">{item.location}</p>
                ) : null}

                {item.tags.length > 0 ? (
                  <p className="mt-[1px] text-[10.5px] text-black">
                    <span className="font-semibold">
                      {isProject ? "Tech Stack:" : "Skills:"}
                    </span>{" "}
                    {item.tags.join(", ")}
                  </p>
                ) : null}

                {item.meta_left ? (
                  <p className="mt-[1px] text-[10.5px] text-neutral-800">
                    {renderFormattedText(
                      item.meta_left,
                      "underline decoration-neutral-600 underline-offset-[2px] text-black",
                    )}
                  </p>
                ) : null}

                {item.body ? (
                  <p className="mt-1 whitespace-pre-wrap">
                    {renderFormattedText(
                      item.body,
                      "underline decoration-neutral-600 underline-offset-[2px] text-black",
                    )}
                  </p>
                ) : null}

                {item.bullets.length > 0 ? (
                  <ul className="mt-[3px] list-disc space-y-[2px] pl-5">
                    {item.bullets.map((b) => (
                      <li key={b.id}>
                        {renderFormattedText(
                          b.text,
                          "underline decoration-neutral-600 underline-offset-[2px] text-black",
                        )}
                        {b.sub_bullets && b.sub_bullets.length > 0 ? (
                          <ul className="mt-[2px] list-[circle] space-y-[1.5px] pl-5">
                            {b.sub_bullets.map((sub, sIdx) => (
                              <li key={sIdx}>
                                {renderFormattedText(
                                  sub,
                                  "underline decoration-neutral-600 underline-offset-[2px] text-black",
                                )}
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      className="resume-print-sheet mx-auto w-full max-w-[210mm] rounded-lg border border-neutral-300 bg-white px-8 py-7 text-black shadow-lg"
      style={{ fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif" }}
    >
      {/* Header matching uploaded resume style */}
      <header className="mb-3.5">
        <h1 className="text-[26px] font-extrabold uppercase leading-tight tracking-[0.02em] text-black">
          {resume.full_name || "YOUR NAME"}
        </h1>
        {(resume.title || resume.subtitle) && (
          <p className="mt-0.5 text-[11.5px] font-medium text-neutral-800">
            {[resume.title, resume.subtitle].filter(Boolean).join(" · ")}
          </p>
        )}
        {contactParts.length > 0 && (
          <p className="mt-1 text-[11px] leading-snug text-black">
            {contactParts.map((part, idx) => {
              const isEmail = part.includes("@");
              return (
                <span key={`${part}-${idx}`}>
                  {idx > 0 ? <span className="mx-1.5 text-neutral-500">|</span> : null}
                  {isEmail ? (
                    <a
                      href={`mailto:${part}`}
                      className="text-black hover:underline"
                    >
                      {part}
                    </a>
                  ) : (
                    part
                  )}
                </span>
              );
            })}
          </p>
        )}
        {visibleLinks.length > 0 && (
          <p className="mt-0.5 text-[11px] leading-snug text-black">
            {visibleLinks.map((lnk, idx) => {
              const safe = sanitizeUrl(lnk.url)!;
              return (
                <span key={lnk.id}>
                  {idx > 0 ? <span className="mx-1.5 text-neutral-500">|</span> : null}
                  <a
                    href={safe}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-neutral-500 underline-offset-[2px] hover:decoration-black"
                  >
                    {lnk.label}
                  </a>
                </span>
              );
            })}
          </p>
        )}
      </header>

      {/* Sections */}
      <div>
        {visibleSections.length === 0 ? (
          <p className="py-12 text-center text-xs text-neutral-400">
            Add or enable visible sections to preview your resume.
          </p>
        ) : (
          visibleSections.map((section) => renderSection(section))
        )}
      </div>
    </div>
  );
}
