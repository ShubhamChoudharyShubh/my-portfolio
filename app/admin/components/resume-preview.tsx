"use client";

import { renderFormattedText, sanitizeUrl } from "@/lib/resume/links";
import type { ResumeFull, ResumeSectionWithItems } from "@/lib/types/portfolio";

const LINK_CLASS =
  "text-black underline decoration-neutral-700 underline-offset-[2px] hover:decoration-black";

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

    const heading = (
      <h2 className="resume-heading-avoid-orphan border-b-[1.5px] border-black pb-[2px] text-[10.5pt] font-bold uppercase leading-tight tracking-[0.03em] text-black">
        {section.title}
      </h2>
    );

    if (section.section_type === "summary") {
      if (!resume.summary_visible || !resume.summary?.trim()) return null;
      return (
        <section key={section.id} className="mt-[10pt] resume-break-inside-avoid">
          {heading}
          <p className="mt-[5pt] whitespace-pre-wrap text-[10pt] leading-[1.38] text-black">
            {renderFormattedText(resume.summary, LINK_CLASS)}
          </p>
        </section>
      );
    }

    if (section.section_type === "skills") {
      return (
        <section key={section.id} className="mt-[10pt]">
          {heading}
          <ul className="mt-[5pt] list-disc space-y-[2.5pt] pl-[16pt] text-[10pt] leading-[1.35] text-black">
            {visibleItems.map((item) => {
              const skillText =
                item.tags.length > 0
                  ? item.tags.join(", ")
                  : item.body || item.subtitle || "";
              return (
                <li key={item.id} className="resume-break-inside-avoid">
                  <span className="font-bold">{item.title}</span>
                  {skillText ? (
                    <>
                      {": "}
                      {renderFormattedText(skillText, LINK_CLASS)}
                    </>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      );
    }

    if (section.section_type === "education") {
      return (
        <section key={section.id} className="mt-[10pt]">
          {heading}
          <div className="mt-[5pt] space-y-[5pt]">
            {visibleItems.map((item) => {
              const primaryHref = sanitizeUrl(item.url);
              return (
                <div key={item.id} className="resume-break-inside-avoid text-[10pt] leading-[1.36] text-black">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="font-bold">
                      {item.title}
                      {primaryHref ? (
                        <>
                          {" ("}
                          <a
                            href={primaryHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={LINK_CLASS}
                          >
                            {item.url_label?.trim() || "Link"}
                          </a>
                          {")"}
                        </>
                      ) : null}
                    </span>
                    {item.date_label ? (
                      <span className="shrink-0 text-[10pt] font-normal text-black">
                        {item.date_label}
                      </span>
                    ) : null}
                  </div>
                  {item.subtitle || item.meta_left ? (
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span>
                        {renderFormattedText(item.subtitle, LINK_CLASS)}
                        {item.subtitle && item.meta_left ? " " : ""}
                        {item.meta_left ? <span>{item.meta_left}</span> : null}
                      </span>
                      {item.location ? (
                        <span className="text-[9.5pt] text-black">
                          {item.location}
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                  {item.bullets.length > 0 && (
                    <ul className="mt-[2pt] list-disc space-y-[1.5pt] pl-[16pt]">
                      {item.bullets.map((b) => (
                        <li key={b.id}>{renderFormattedText(b.text, LINK_CLASS)}</li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      );
    }

    if (section.section_type === "achievements") {
      return (
        <section key={section.id} className="mt-[10pt]">
          {heading}
          <ul className="mt-[5pt] list-disc space-y-[2.5pt] pl-[16pt] text-[10pt] leading-[1.35] text-black">
            {visibleItems.map((item) => {
              const primaryHref = sanitizeUrl(item.url);
              return (
                <li key={item.id} className="resume-break-inside-avoid">
                  {item.title ? (
                    <span className="font-semibold">
                      {renderFormattedText(item.title, LINK_CLASS)}
                      {item.subtitle || item.body ? ": " : ""}
                    </span>
                  ) : null}
                  {item.subtitle
                    ? renderFormattedText(item.subtitle, LINK_CLASS)
                    : null}
                  {item.body ? renderFormattedText(item.body, LINK_CLASS) : null}
                  {primaryHref ? (
                    <>
                      {" ("}
                      <a
                        href={primaryHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={LINK_CLASS}
                      >
                        {item.url_label?.trim() || "Link"}
                      </a>
                      {")"}
                    </>
                  ) : null}
                  {item.date_label ? (
                    <span className="ml-1.5 text-[9.5pt] text-black">
                      ({item.date_label})
                    </span>
                  ) : null}
                  {item.bullets.length > 0 && (
                    <ul className="mt-[1.5pt] list-[circle] space-y-[1.5pt] pl-[16pt]">
                      {item.bullets.map((b) => (
                        <li key={b.id}>{renderFormattedText(b.text, LINK_CLASS)}</li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      );
    }

    // projects, experience, custom
    return (
      <section key={section.id} className="mt-[10pt]">
        {heading}
        <div className="mt-[5pt] space-y-[7pt]">
          {visibleItems.map((item) => {
            const primaryHref = sanitizeUrl(item.url);
            const secondaryHref = sanitizeUrl(item.secondary_url);
            const isProject = section.section_type === "projects";

            return (
              <div
                key={item.id}
                className="text-[10pt] leading-[1.35] text-black resume-break-inside-avoid"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <div className="min-w-0 font-bold">
                    {item.title}
                    {primaryHref ? (
                      <>
                        {" ("}
                        <a
                          href={primaryHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={LINK_CLASS}
                        >
                          {item.url_label?.trim() || "Live"}
                        </a>
                        {")"}
                      </>
                    ) : null}
                    {secondaryHref ? (
                      <>
                        {" ("}
                        <a
                          href={secondaryHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={LINK_CLASS}
                        >
                          {item.secondary_url_label?.trim() || "Github"}
                        </a>
                        {")"}
                      </>
                    ) : null}
                    {!isProject && item.subtitle ? (
                      <span className="font-bold"> — {item.subtitle}</span>
                    ) : null}
                    {isProject && (primaryHref || secondaryHref) ? ":" : ""}
                  </div>
                  {item.date_label ? (
                    <span className="shrink-0 text-[10pt] font-normal text-black">
                      {item.date_label}
                    </span>
                  ) : null}
                </div>

                {isProject && item.subtitle ? (
                  <p className="mt-[1pt] text-[9.5pt] italic text-black">
                    {renderFormattedText(item.subtitle, LINK_CLASS)}
                  </p>
                ) : null}

                {item.location ? (
                  <p className="text-[9.5pt] text-black">{item.location}</p>
                ) : null}

                {item.tags.length > 0 ? (
                  <p className="mt-[1pt] text-[10pt] text-black">
                    <span className="font-bold">
                      {isProject ? "Tech Stack:" : "Skills:"}
                    </span>{" "}
                    {item.tags.join(", ")}
                  </p>
                ) : null}

                {item.meta_left ? (
                  <p className="mt-[1pt] text-[9.5pt] text-black">
                    {renderFormattedText(item.meta_left, LINK_CLASS)}
                  </p>
                ) : null}

                {item.body ? (
                  <p className="mt-[2pt] whitespace-pre-wrap">
                    {renderFormattedText(item.body, LINK_CLASS)}
                  </p>
                ) : null}

                {item.bullets.length > 0 ? (
                  <ul className="mt-[2.5pt] list-disc space-y-[2pt] pl-[16pt]">
                    {item.bullets.map((b) => (
                      <li key={b.id}>
                        {renderFormattedText(b.text, LINK_CLASS)}
                        {b.sub_bullets && b.sub_bullets.length > 0 ? (
                          <ul className="mt-[1.5pt] list-[circle] space-y-[1.5pt] pl-[16pt]">
                            {b.sub_bullets.map((sub, sIdx) => (
                              <li key={sIdx}>
                                {renderFormattedText(sub, LINK_CLASS)}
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
      </section>
    );
  };

  return (
    <div
      data-resume-sheet="true"
      className="resume-print-sheet mx-auto w-full max-w-[210mm] rounded-sm border border-neutral-300 bg-white px-[14mm] py-[11mm] text-black shadow-lg print:m-0 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none"
      style={{
        fontFamily:
          "Calibri, 'Segoe UI', 'Liberation Sans', Arial, Helvetica, sans-serif",
      }}
    >
      {/* Header matching uploaded Shubham_Resume_81fe912b.pdf */}
      <header>
        <h1 className="text-[24pt] font-extrabold uppercase leading-[1.08] tracking-[0.015em] text-black">
          {resume.full_name || "YOUR NAME"}
        </h1>
        {(resume.title || resume.subtitle) && (
          <p className="mt-[2pt] text-[10.5pt] font-medium text-neutral-900">
            {[resume.title, resume.subtitle].filter(Boolean).join(" | ")}
          </p>
        )}
        {contactParts.length > 0 && (
          <p className="mt-[4pt] text-[10pt] leading-[1.3] text-black">
            {contactParts.map((part, idx) => {
              const isEmail = part.includes("@");
              return (
                <span key={`${part}-${idx}`}>
                  {idx > 0 ? <span className="mx-[5pt] text-black">|</span> : null}
                  {isEmail ? (
                    <a
                      href={`mailto:${part}`}
                      className="text-black no-underline hover:underline"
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
          <p className="mt-[1.5pt] text-[10pt] leading-[1.3] text-black">
            {visibleLinks.map((lnk, idx) => {
              const safe = sanitizeUrl(lnk.url)!;
              return (
                <span key={lnk.id}>
                  {idx > 0 ? <span className="mx-[5pt] text-black">|</span> : null}
                  <a
                    href={safe}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-black no-underline hover:underline"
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
