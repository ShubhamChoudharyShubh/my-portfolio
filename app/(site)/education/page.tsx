import { DataError } from "../../components/data-error";
import { ScrollTimeline } from "../../components/scroll-timeline";
import { SupabaseMissing } from "../../components/supabase-missing";
import { fetchEducation, parseDescriptionLines } from "@/lib/data/portfolio";
import { createPublicSupabaseClient } from "@/lib/supabase/server";

export const revalidate = 3600;

const yearBadgeClass =
  "inline-flex w-fit shrink-0 items-center rounded-full border border-neutral-200 bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-800 sm:px-3 sm:text-[13px] md:absolute md:right-4 md:top-4 md:mt-0";

export default async function EducationPage() {
  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return <SupabaseMissing />;
  }

  let education;
  try {
    education = await fetchEducation(supabase);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return <DataError message={message} />;
  }

  if (education.length === 0) {
    return (
      <section className="space-y-6">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-neutral-900">
            Education
          </h1>
          <div className="mt-2 h-px w-16 bg-neutral-900" />
        </div>
        <p className="text-sm text-neutral-600">
          No education entries yet.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-neutral-900">
          Education
        </h1>
        <div className="mt-2 h-px w-16 bg-neutral-900" />
      </div>

      <ScrollTimeline
        items={education.map((edu) => {
          const bullets = edu.field ? parseDescriptionLines(edu.field) : [];
          return {
            id: edu.id,
            content: (
              <article className="relative min-w-0 rounded-2xl border border-neutral-200 bg-white px-4 py-5 sm:px-5 sm:py-6">
                <h2 className="text-lg font-semibold leading-snug text-neutral-900 md:pr-28">
                  {edu.title}
                </h2>

                <span className={`mt-2 ${yearBadgeClass}`}>
                  {edu.start_year}–{edu.end_year}
                </span>

                <p className="mt-3 text-sm font-medium text-neutral-800">
                  {edu.institute}
                </p>

                {bullets.length > 0 ? (
                  <ul className="mt-4 list-inside list-disc space-y-2 text-sm leading-relaxed text-neutral-700">
                    {bullets.map((item, idx) => (
                      <li key={`${edu.id}-b-${idx}`} className="pl-1">
                        <span className="relative -left-1">{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}

              {edu.score ? (
                <ul className="mt-4 space-y-1.5 text-sm font-medium text-neutral-800">
                  <li>{edu.score}</li>
                </ul>
              ) : null}

              {edu.tech_stack && edu.tech_stack.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {edu.tech_stack.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center rounded-full border border-neutral-300 bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-800"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              ) : null}
            </article>
            ),
          };
        })}
      />
    </section>
  );
}
