"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { ProjectRow } from "@/lib/types/portfolio";
import { ProjectCard } from "./project-card";

type ProjectsClientProps = {
  projects: ProjectRow[];
  categories: string[];
  selectedCategory: string;
  currentPage: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
};

function buildProjectsHref(category: string, page: number) {
  const params = new URLSearchParams();
  if (category && category !== "All") {
    params.set("category", category);
  }
  if (page > 1) {
    params.set("page", String(page));
  }
  const qs = params.toString();
  return qs ? `/projects?${qs}` : "/projects";
}

function getPageNumbers(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  if (current > 3) pages.push("ellipsis");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i += 1) {
    pages.push(i);
  }
  if (current < total - 2) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function ProjectsClient({
  projects,
  categories,
  selectedCategory,
  currentPage,
  totalPages,
  totalCount,
  pageSize,
}: ProjectsClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const navigate = (category: string, page: number) => {
    const href = buildProjectsHref(category, page);
    startTransition(() => {
      router.push(href, { scroll: true });
    });
  };

  if (totalCount === 0 && selectedCategory === "All") {
    return (
      <section>
        <div className="mb-8">
          <h1 className="text-2xl font-medium text-neutral-900 dark:text-neutral-50">
            Projects
          </h1>
        </div>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          No projects yet.
        </p>
      </section>
    );
  }

  const startItem = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalCount);
  const pageNumbers = getPageNumbers(currentPage, totalPages);

  return (
    <section>
      <div className="mb-8 flex flex-col gap-3 sm:gap-4 lg:flex-row lg:flex-wrap lg:items-baseline lg:justify-between lg:gap-x-8 lg:gap-y-2">
        <h1 className="shrink-0 text-2xl font-medium text-neutral-900 dark:text-neutral-50">
          Projects
        </h1>
        <div
          className="flex min-w-0 flex-nowrap items-center gap-2 overflow-x-auto overflow-y-hidden overscroll-x-contain pb-1 pt-0.5 scrollbar-hide sm:gap-2.5 lg:min-w-0 lg:flex-1 lg:flex-wrap lg:justify-end lg:gap-x-2 lg:gap-y-2 lg:overflow-x-visible lg:pb-0 lg:pt-0"
          role="tablist"
          aria-label="Project categories"
        >
          {categories.map((tab) => {
            const isActive = selectedCategory === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={isActive}
                disabled={isPending}
                onClick={() => navigate(tab, 1)}
                className={`shrink-0 whitespace-nowrap px-3 py-2 text-sm font-medium transition-[color,border-color] duration-200 ease-in-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-400 dark:focus-visible:outline-neutral-600 ${
                  isActive
                    ? "border-b-2 border-neutral-900 text-neutral-900 dark:border-neutral-100 dark:text-neutral-50"
                    : "border-b-2 border-transparent text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {projects.length === 0 ? (
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          No projects found in this category.
        </p>
      ) : (
        <div
          className={`grid grid-cols-1 gap-6 transition-opacity duration-200 sm:grid-cols-2 lg:grid-cols-3 ${
            isPending ? "opacity-60" : "opacity-100"
          }`}
        >
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <nav
          aria-label="Projects pagination"
          className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-neutral-200 pt-6 dark:border-neutral-800 sm:flex-row"
        >
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Showing <span className="font-medium text-neutral-800 dark:text-neutral-200">{startItem}–{endItem}</span> of{" "}
            <span className="font-medium text-neutral-800 dark:text-neutral-200">{totalCount}</span> projects
          </p>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              disabled={isPending || currentPage <= 1}
              onClick={() => navigate(selectedCategory, currentPage - 1)}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-200 dark:hover:bg-neutral-900"
            >
              <ChevronLeft size={14} /> Prev
            </button>

            {pageNumbers.map((item, idx) =>
              item === "ellipsis" ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-1.5 text-xs text-neutral-400 dark:text-neutral-500"
                >
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  disabled={isPending}
                  aria-current={item === currentPage ? "page" : undefined}
                  onClick={() => navigate(selectedCategory, item)}
                  className={`inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                    item === currentPage
                      ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900"
                      : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-200 dark:hover:bg-neutral-900"
                  }`}
                >
                  {item}
                </button>
              ),
            )}

            <button
              type="button"
              disabled={isPending || currentPage >= totalPages}
              onClick={() => navigate(selectedCategory, currentPage + 1)}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-200 dark:hover:bg-neutral-900"
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </nav>
      )}
    </section>
  );
}
