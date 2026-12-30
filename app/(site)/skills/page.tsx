import { DataError } from "../../components/data-error";
import { SupabaseMissing } from "../../components/supabase-missing";
import { fetchSkillsByCategory } from "@/lib/data/portfolio";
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
                  <SkillIcon icon={category.icon} className="h-5 w-5" />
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

            <div className="mt-4 flex flex-wrap gap-2">
              {category.skills.map((skill) => (
                <span
                  key={skill.id}
                  className="inline-flex items-center rounded-full border border-neutral-300 bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                >
                  {skill.name}
                </span>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
