export default function ProjectsLoading() {
  return (
    <section className="animate-pulse" aria-busy="true">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="h-8 w-32 rounded-lg bg-neutral-200 dark:bg-neutral-800" />
        <div className="flex gap-2">
          <div className="h-8 w-14 rounded-lg bg-neutral-200 dark:bg-neutral-800" />
          <div className="h-8 w-20 rounded-lg bg-neutral-200 dark:bg-neutral-800" />
          <div className="h-8 w-20 rounded-lg bg-neutral-200 dark:bg-neutral-800" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-64 rounded-2xl border border-neutral-200 bg-neutral-100/70 dark:border-neutral-800 dark:bg-neutral-900/50"
          />
        ))}
      </div>
    </section>
  );
}
