"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type TimelineItem = {
  id: string;
  content: ReactNode;
};

type ScrollTimelineProps = {
  items: TimelineItem[];
};

export function ScrollTimeline({ items }: ScrollTimelineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dotRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const [lineMetrics, setLineMetrics] = useState<{
    top: number;
    height: number;
  }>({ top: 0, height: 0 });
  const [progress, setProgress] = useState(0);
  const [activeDots, setActiveDots] = useState<boolean[]>(() =>
    items.map((_, idx) => idx === 0),
  );

  useEffect(() => {
    let rafId: number | null = null;

    const update = () => {
      rafId = null;
      const container = containerRef.current;
      if (!container || items.length === 0) return;

      const containerRect = container.getBoundingClientRect();
      const firstDot = dotRefs.current[0];
      const lastDot = dotRefs.current[items.length - 1];
      if (!firstDot || !lastDot) return;

      const firstRect = firstDot.getBoundingClientRect();
      const lastRect = lastDot.getBoundingClientRect();

      const firstCenter = firstRect.top + firstRect.height / 2;
      const lastCenter = lastRect.top + lastRect.height / 2;
      const relativeTop = firstCenter - containerRect.top;
      const spanHeight = Math.max(0, lastCenter - firstCenter);

      setLineMetrics((prev) =>
        Math.abs(prev.top - relativeTop) < 0.5 &&
        Math.abs(prev.height - spanHeight) < 0.5
          ? prev
          : { top: relativeTop, height: spanHeight },
      );

      const viewportH = window.innerHeight || 800;
      const triggerY = viewportH * 0.68;
      const atBottom =
        window.scrollY + viewportH >=
        document.documentElement.scrollHeight - 28;

      let nextProgress = 0;
      if (spanHeight <= 0) {
        nextProgress = 1;
      } else if (atBottom) {
        nextProgress = 1;
      } else {
        nextProgress = (triggerY - firstCenter) / spanHeight;
        nextProgress = Math.max(0, Math.min(1, nextProgress));
      }

      setProgress(nextProgress);

      const reachedY = atBottom
        ? Number.POSITIVE_INFINITY
        : firstCenter + spanHeight * nextProgress + 2;

      const nextActive = items.map((_, idx) => {
        if (idx === 0) return true;
        const dotEl = dotRefs.current[idx];
        if (!dotEl) return false;
        const r = dotEl.getBoundingClientRect();
        const center = r.top + r.height / 2;
        return center <= reachedY;
      });

      setActiveDots((prev) =>
        prev.length === nextActive.length &&
        prev.every((v, i) => v === nextActive[i])
          ? prev
          : nextActive,
      );
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);

    const ro = new ResizeObserver(scheduleUpdate);
    if (containerRef.current) {
      ro.observe(containerRef.current);
    }

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      ro.disconnect();
    };
  }, [items]);

  return (
    <div ref={containerRef} className="relative -mr-2 sm:mr-0">
      {/* Base gray track line connecting first dot to last dot */}
      {lineMetrics.height > 0 && (
        <div
          aria-hidden
          className="pointer-events-none absolute right-[calc(0.4375rem-1px)] w-[2px] overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800 sm:right-[calc(1.125rem-1px)]"
          style={{
            top: `${lineMetrics.top}px`,
            height: `${lineMetrics.height}px`,
          }}
        >
          {/* Smooth theme-aware progress fill */}
          <div
            className="h-full w-full origin-top rounded-full bg-neutral-900 transition-transform duration-150 ease-out dark:bg-white"
            style={{
              transform: `scaleY(${progress})`,
            }}
          />
        </div>
      )}

      <ul>
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          const isActive = activeDots[index] ?? index === 0;
          return (
            <li
              key={item.id}
              className={`grid grid-cols-[minmax(0,1fr)_0.875rem] gap-x-2 sm:grid-cols-[minmax(0,1fr)_2.25rem] sm:gap-x-6 ${
                isLast ? "pb-0" : "pb-7 sm:pb-10"
              }`}
            >
              <div className="min-w-0">{item.content}</div>

              <div
                className="relative z-[1] flex justify-center sm:pt-1"
                aria-hidden
              >
                <div className="mt-5 flex h-5 w-3.5 items-center justify-center sm:mt-6 sm:h-6 sm:w-6">
                  <span
                    ref={(el) => {
                      dotRefs.current[index] = el;
                    }}
                    className={`block h-2.5 w-2.5 rounded-full border-2 transition-all duration-300 ease-out ${
                      isActive
                        ? "scale-110 border-neutral-900 bg-neutral-900 shadow-[0_0_0_3px_rgba(23,23,23,0.14)] dark:border-white dark:bg-white dark:shadow-[0_0_0_3px_rgba(255,255,255,0.2)]"
                        : "scale-100 border-neutral-300 bg-neutral-100 dark:border-neutral-600 dark:bg-neutral-900"
                    }`}
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
