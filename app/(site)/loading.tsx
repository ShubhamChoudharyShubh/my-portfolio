export default function SiteLoading() {
  return (
    <section className="space-y-8 animate-pulse" aria-busy="true">
      <div className="space-y-2">
        <div className="h-8 w-40 rounded-lg bg-neutral-200 dark:bg-neutral-800" />
        <div className="h-px w-16 bg-neutral-300 dark:bg-neutral-700" />
      </div>
      <div className="space-y-4">
        <div className="h-28 rounded-2xl border border-neutral-200 bg-neutral-100/70 dark:border-neutral-800 dark:bg-neutral-900/50" />
        <div className="h-28 rounded-2xl border border-neutral-200 bg-neutral-100/70 dark:border-neutral-800 dark:bg-neutral-900/50" />
      </div>
    </section>
  );
}
