"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { BarChart3, Globe, RefreshCw, TrendingUp, User } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { GhostButton } from "@/app/components/forms/fields";

type PageViewRow = {
  id: string;
  path: string;
  country_code: string;
  country: string;
  visitor_id: string;
  session_id: string;
  created_at: string;
};

type RangeKey = "7d" | "30d" | "all";

function formatDayLabel(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00`);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export function AnalyticsDashboard({ supabase }: { supabase: SupabaseClient }) {
  const [range, setRange] = useState<RangeKey>("7d");
  const [rows, setRows] = useState<PageViewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    let query = supabase
      .from("page_views")
      .select("id, path, country_code, country, visitor_id, session_id, created_at")
      .order("created_at", { ascending: false })
      .limit(10000);

    if (range !== "all") {
      const days = range === "7d" ? 7 : 30;
      const since = new Date(Date.now() - days * 86400 * 1000).toISOString();
      query = query.gte("created_at", since);
    }

    const { data, error } = await query;
    if (error) {
      setErrorMsg(error.message);
      setRows([]);
    } else {
      setRows((data ?? []) as PageViewRow[]);
    }
    setLoading(false);
  }, [supabase, range]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const metrics = useMemo(() => {
    const totalViews = rows.length;
    const uniqueVisitorsSet = new Set<string>();
    const sessionCounts = new Map<string, number>();
    const countryMap = new Map<string, { code: string; views: number; visitors: Set<string> }>();
    const pageMap = new Map<string, { views: number; visitors: Set<string> }>();
    const dailyMap = new Map<string, { views: number; visitors: Set<string> }>();

    for (const r of rows) {
      const vid = r.visitor_id || "anon";
      const sid = r.session_id || vid;
      uniqueVisitorsSet.add(vid);
      sessionCounts.set(sid, (sessionCounts.get(sid) ?? 0) + 1);

      const cName = r.country?.trim() || "Unknown";
      const cEntry = countryMap.get(cName) ?? {
        code: r.country_code || "UN",
        views: 0,
        visitors: new Set<string>(),
      };
      cEntry.views += 1;
      cEntry.visitors.add(vid);
      countryMap.set(cName, cEntry);

      const pKey = r.path || "/";
      const pEntry = pageMap.get(pKey) ?? { views: 0, visitors: new Set<string>() };
      pEntry.views += 1;
      pEntry.visitors.add(vid);
      pageMap.set(pKey, pEntry);

      const dayKey = r.created_at.slice(0, 10);
      const dEntry = dailyMap.get(dayKey) ?? { views: 0, visitors: new Set<string>() };
      dEntry.views += 1;
      dEntry.visitors.add(vid);
      dailyMap.set(dayKey, dEntry);
    }

    const totalSessions = sessionCounts.size;
    let bouncedSessions = 0;
    sessionCounts.forEach((cnt) => {
      if (cnt === 1) bouncedSessions += 1;
    });
    const bounceRate =
      totalSessions > 0 ? `${Math.round((bouncedSessions / totalSessions) * 100)}%` : "0%";

    const countries = Array.from(countryMap.entries())
      .map(([country, info]) => ({
        country,
        code: info.code,
        views: info.views,
        visitors: info.visitors.size,
        pct: totalViews > 0 ? Math.round((info.views / totalViews) * 100) : 0,
      }))
      .sort((a, b) => b.views - a.views);

    const pages = Array.from(pageMap.entries())
      .map(([path, info]) => ({
        path,
        views: info.views,
        visitors: info.visitors.size,
      }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 8);

    // Fill daily chart timeline for 7d/30d, or sorted existing dates for "all"
    let dailySeries: { day: string; views: number; visitors: number }[] = [];
    if (range === "7d" || range === "30d") {
      const days = range === "7d" ? 7 : 30;
      const now = new Date();
      for (let i = days - 1; i >= 0; i--) {
        const dt = new Date(now.getTime() - i * 86400 * 1000);
        const key = dt.toISOString().slice(0, 10);
        const info = dailyMap.get(key);
        dailySeries.push({
          day: formatDayLabel(key),
          views: info?.views ?? 0,
          visitors: info?.visitors.size ?? 0,
        });
      }
    } else {
      dailySeries = Array.from(dailyMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, info]) => ({
          day: formatDayLabel(key),
          views: info.views,
          visitors: info.visitors.size,
        }));
    }

    const topCountry = countries[0]?.country ?? "—";

    return {
      totalViews,
      uniqueVisitors: uniqueVisitorsSet.size,
      bounceRate,
      topCountry,
      countries,
      pages,
      dailySeries,
    };
  }, [rows, range]);

  const statsArr = [
    {
      label: "Total Page Views",
      value: metrics.totalViews.toLocaleString(),
      icon: BarChart3,
      color: "text-blue-500",
    },
    {
      label: "Unique Visitors",
      value: metrics.uniqueVisitors.toLocaleString(),
      icon: User,
      color: "text-purple-500",
    },
    {
      label: "Bounce Rate",
      value: metrics.bounceRate,
      icon: TrendingUp,
      color: "text-emerald-500",
    },
    {
      label: "Top Country",
      value: metrics.topCountry,
      icon: Globe,
      color: "text-amber-500",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-xl border border-neutral-200 bg-white p-1 dark:border-neutral-800 dark:bg-neutral-900">
          {(
            [
              { key: "7d", label: "Last 7 Days" },
              { key: "30d", label: "Last 30 Days" },
              { key: "all", label: "All Time" },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setRange(item.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                range === item.key
                  ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                  : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <GhostButton
          type="button"
          disabled={loading}
          onClick={() => void loadAnalytics()}
          className="gap-1.5 text-xs"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          Refresh Analytics
        </GhostButton>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
          Analytics table not ready yet ({errorMsg}). Run the{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5 text-xs dark:bg-amber-900/60">
            page_views
          </code>{" "}
          SQL migration in Supabase to start recording live traffic and countries.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statsArr.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/50"
          >
            <div className="flex items-center gap-4">
              <div
                className={`rounded-xl bg-neutral-100 p-3 dark:bg-neutral-800 ${stat.color}`}
              >
                <stat.icon size={24} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400">
                  {stat.label}
                </p>
                <p className="truncate text-2xl font-bold text-neutral-900 dark:text-neutral-50">
                  {loading ? "…" : stat.value}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/50">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
              Traffic Overview
            </h2>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              Live page views per day
            </p>
          </div>
          <div className="h-[280px] w-full pt-2">
            {metrics.dailySeries.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-neutral-500">
                No visits recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metrics.dailySeries}>
                  <defs>
                    <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#88888820"
                  />
                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#888" }}
                    dy={8}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#888" }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#171717",
                      border: "none",
                      borderRadius: "10px",
                      color: "#fff",
                    }}
                    itemStyle={{ color: "#fff" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="views"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorViews)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/50">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
              Visitor Activity
            </h2>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              Daily unique visitors
            </p>
          </div>
          <div className="h-[280px] w-full pt-2">
            {metrics.dailySeries.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-neutral-500">
                No visitors recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.dailySeries}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#88888820"
                  />
                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#888" }}
                    dy={8}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#888" }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#171717",
                      border: "none",
                      borderRadius: "10px",
                      color: "#fff",
                    }}
                    itemStyle={{ color: "#fff" }}
                  />
                  <Bar dataKey="visitors" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      {/* Countries & Top Pages breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/50">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
              Views by Country
            </h2>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              Live breakdown detected automatically on Vercel / Cloudflare headers
            </p>
          </div>

          {metrics.countries.length === 0 ? (
            <p className="py-6 text-center text-sm text-neutral-500">
              No country data recorded yet.
            </p>
          ) : (
            <div className="space-y-3">
              {metrics.countries.map((c) => (
                <div key={c.country} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-neutral-900 dark:text-neutral-100">
                      {c.country}
                      {c.code && c.code !== "UN" ? (
                        <span className="ml-1.5 text-xs text-neutral-400">
                          {c.code}
                        </span>
                      ) : null}
                    </span>
                    <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                      {c.views.toLocaleString()} views · {c.visitors} visitors ({c.pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                    <div
                      className="h-full rounded-full bg-neutral-900 transition-all dark:bg-neutral-100"
                      style={{ width: `${Math.max(c.pct, 2)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/50">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
              Top Pages
            </h2>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              Most visited pages in the selected period
            </p>
          </div>

          {metrics.pages.length === 0 ? (
            <p className="py-6 text-center text-sm text-neutral-500">
              No page views recorded yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {metrics.pages.map((p) => (
                <div
                  key={p.path}
                  className="flex items-center justify-between rounded-xl border border-neutral-200/80 px-3.5 py-2.5 text-sm dark:border-neutral-800"
                >
                  <span className="truncate font-mono text-xs text-neutral-900 dark:text-neutral-100">
                    {p.path}
                  </span>
                  <span className="ml-3 shrink-0 text-xs font-medium text-neutral-600 dark:text-neutral-300">
                    {p.views.toLocaleString()} views · {p.visitors} visitors
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
