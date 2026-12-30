import { ExternalLink } from "lucide-react";
import { DataError } from "../../components/data-error";
import { SupabaseMissing } from "../../components/supabase-missing";
import { fetchSkillsByCategory } from "@/lib/data/portfolio";
import { sanitizeUrl } from "@/lib/resume/links";
import { SkillIcon } from "@/lib/skills/icons";
import { createPublicSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function SkillsPage() {
  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return <SupabaseMissing />;
  }

  let categories;
  try {
    categories = await fetchSkillsByCategory(supabase, true);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return <DataError message={message} />;
  }

  const nonEmptyCategories = categories.filter((c) => c.skills.length > 0);

  if (nonEmptyCategories.length === 0) {
    return (
      <section className="space-y-6">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
            Skills
          </h1>
          <div className="mt-2 h-px w-16 bg-neutral-900 dark:bg-neutral-100" />
        </div>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          No skills published yet.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
          Skills
        </h1>
        <div className="mt-2 h-px w-16 bg-neutral-900 dark:bg-neutral-100" />
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {nonEmptyCategories.map((category) => (
          <article
            key={category.id}
            className="flex flex-col rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-950 sm:p-6"
          >
            <div className="flex items-start gap-3">
              {category.icon ? (
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-neutral-100 text-neutral-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100">
                  <SkillIcon icon={category.icon} className="h-4 w-4" />
                </div>
              ) : null}
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-semibold leading-snug text-neutral-900 dark:text-white">
                  {category.name}
                </h2>
                {category.description ? (
                  <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                    {category.description}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {category.skills.map((skill) => {
                const safeHref = sanitizeUrl(skill.url);
                const inner = (
                  <div className="flex items-start justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3 py-2.5 transition-colors hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900/60 dark:hover:border-neutral-700">
                    <div className="flex min-w-0 items-start gap-2.5">
                      {skill.icon ? (
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center text-neutral-700 dark:text-neutral-200">
                          <SkillIcon icon={skill.icon} className="h-4 w-4" />
                        </span>
                      ) : null}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">
                          {skill.name}
                        </p>
                        {skill.proficiency ? (
                          <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                            {skill.proficiency}
                          </p>
                        ) : null}
                        {skill.description ? (
                          <p className="mt-0.5 text-xs leading-snug text-neutral-600 dark:text-neutral-400">
                            {skill.description}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    {safeHref ? (
                      <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-400" />
                    ) : null}
                  </div>
                );

                return safeHref ? (
                  <a
                    key={skill.id}
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                  >
                    {inner}
                  </a>
                ) : (
                  <div key={skill.id}>{inner}</div>
                );
              })}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
