import { DataError } from "../../components/data-error";
import { SupabaseMissing } from "../../components/supabase-missing";
import { fetchProjectsPaginated } from "@/lib/data/portfolio";
import { createPublicSupabaseClient } from "@/lib/supabase/server";
import { ProjectsClient } from "./projects-client";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const PROJECTS_PER_PAGE = 6;

type ProjectsPageProps = {
  searchParams: Promise<{ page?: string; category?: string }>;
};

export default async function ProjectsPage({ searchParams }: ProjectsPageProps) {
  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return <SupabaseMissing />;
  }

  const params = await searchParams;
  const parsedPage = Number.parseInt(params.page ?? "1", 10);
  const currentPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const currentCategory = params.category?.trim() || "All";

  let result;
  try {
    result = await fetchProjectsPaginated(supabase, {
      page: currentPage,
      pageSize: PROJECTS_PER_PAGE,
      category: currentCategory,
      onlyVisible: true,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return <DataError message={message} />;
  }

  return (
    <ProjectsClient
      projects={result.projects}
      categories={result.categories}
      selectedCategory={currentCategory}
      currentPage={result.page}
      totalPages={result.totalPages}
      totalCount={result.totalCount}
      pageSize={result.pageSize}
    />
  );
}
