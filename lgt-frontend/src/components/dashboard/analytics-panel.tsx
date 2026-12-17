"use client";

import { useCallback, useEffect, useState } from "react";

type CountRow = { label: string; views: number };
type CampaignRow = { source: string; medium: string; name: string; views: number };
type DayRow = { day: string; views: number };
type OnlineReport = { visitors: number; sessions: number; asOf: string };
type Report = {
  days: number;
  pageViews: number;
  uniqueVisitors: number;
  sessions: number;
  pagesPerSession: number;
  sources: CountRow[];
  referrers: CountRow[];
  campaigns: CampaignRow[];
  countries: CountRow[];
  locations: CountRow[];
  searchTerms: CountRow[];
  pages: CountRow[];
  devices: CountRow[];
  daily: DayRow[];
};

const numberFormat = new Intl.NumberFormat();

function StatList({ title, rows, emptyText }: { title: string; rows: CountRow[]; emptyText: string }) {
  const max = Math.max(1, ...rows.map((row) => row.views));
  return (
    <section className="rounded-xl border border-stone-200/80 bg-white p-5 shadow-sm sm:p-6">
      <h3 className="text-base font-semibold text-emerald-950">{title}</h3>
      {rows.length ? <ol className="mt-4 space-y-3">
        {rows.map((row) => (
          <li key={row.label} className="grid gap-1.5">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 truncate text-stone-700" title={row.label}>{row.label}</span>
              <span className="shrink-0 font-semibold tabular-nums text-emerald-950">{numberFormat.format(row.views)}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-stone-100"><div className="h-full rounded-full bg-emerald-700" style={{ width: `${Math.max(2, (row.views / max) * 100)}%` }} /></div>
          </li>
        ))}
      </ol> : <p className="mt-4 text-sm leading-6 text-stone-500">{emptyText}</p>}
    </section>
  );
}

export function AnalyticsPanel() {
  const [days, setDays] = useState(30);
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [resetting, setResetting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [online, setOnline] = useState<OnlineReport | null>(null);

  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    fetch(`/api/admin/analytics?days=${days}`, { credentials: "same-origin", cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Traffic analytics could not be loaded. Refresh the page and sign in again if prompted.");
        return response.json() as Promise<Report>;
      })
      .then((data) => { setReport(data); setError(""); })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        setError(reason instanceof Error ? reason.message : "Traffic analytics could not be loaded.");
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [days, reloadKey]);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const loadOnline = () => {
      fetch("/api/admin/analytics/online", { credentials: "same-origin", cache: "no-store", signal: controller.signal })
        .then(async (response) => {
          if (!response.ok) throw new Error("Online visitor count is unavailable.");
          return response.json() as Promise<OnlineReport>;
        })
        .then((data) => { if (!cancelled) setOnline(data); })
        .catch(() => undefined);
    };
    loadOnline();
    const interval = window.setInterval(loadOnline, 30_000);
    return () => { cancelled = true; controller.abort(); window.clearInterval(interval); };
  }, []);

  async function resetAnalytics() {
    if (!window.confirm("Clear all recorded website traffic? This permanently deletes analytics events, including visitor, source, campaign, keyword, and location reports.")) return;
    setResetting(true);
    setError("");
    try {
      const response = await fetch("/api/admin/analytics/reset", { method: "POST", credentials: "same-origin" });
      const result = await response.json() as { deleted?: number };
      if (!response.ok) throw new Error("Analytics could not be reset.");
      setNotice(`Analytics cleared. ${numberFormat.format(result.deleted ?? 0)} records were removed; new visits will start at zero.`);
      refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Analytics could not be reset.");
    } finally {
      setResetting(false);
    }
  }

  const maxDaily = Math.max(1, ...(report?.daily.map((row) => row.views) ?? []));
  const totalViews = report?.pageViews ?? 0;
  const isEmpty = !loading && report?.pageViews === 0;

  return (
    <section aria-labelledby="analytics-title" className="mt-6 space-y-5">
      <div className="flex flex-col gap-4 rounded-xl border border-stone-200/80 bg-white p-5 shadow-sm sm:flex-row sm:items-end sm:justify-between sm:p-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#a87923]">Live site analytics</p>
          <h2 id="analytics-title" className="mt-2 text-2xl font-semibold text-emerald-950">Audience and discovery</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-stone-600">The new traffic counter starts at zero. Visits are counted from this release onward.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="analytics-period">Analytics period</label>
          <select id="analytics-period" value={days} onChange={(event) => setDays(Number(event.target.value))} className="rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-700">
            <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option>
          </select>
          <button type="button" onClick={refresh} disabled={loading} className="rounded-lg border border-stone-200 px-3 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50">Refresh</button>
          <button type="button" onClick={() => void resetAnalytics()} disabled={resetting || loading || totalViews === 0} className="rounded-lg border border-rose-200 px-3 py-2.5 text-sm font-semibold text-rose-800 hover:bg-rose-50 disabled:opacity-50">{resetting ? "Resetting…" : "Reset analytics"}</button>
        </div>
      </div>

      <article className="flex flex-col gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between" aria-live="polite">
        <div className="flex items-center gap-3">
          <span className="relative flex h-3 w-3" aria-hidden="true"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" /><span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-600" /></span>
          <div><h3 className="font-semibold text-emerald-950">Online now</h3><p className="text-sm text-emerald-900/75">Visitors active in the last 5 minutes</p></div>
        </div>
        <p className="text-3xl font-semibold tabular-nums text-emerald-950">{online ? numberFormat.format(online.visitors) : "—"} <span className="text-sm font-medium">{online?.visitors === 1 ? "visitor" : "visitors"}</span></p>
      </article>

      {error ? <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">{error}</p> : null}
      {notice ? <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">{notice}</p> : null}
      {isEmpty ? <div className="rounded-xl border border-blue-200 bg-blue-50/80 p-4 text-sm leading-6 text-blue-950"><strong>No visits recorded yet.</strong> This fresh analytics report will fill in as visitors browse the site. Use campaign tags when sharing links to separate Facebook, Tabinago, and other promotion traffic.</div> : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Traffic summary">
        {[
          { label: "Page views", value: report?.pageViews ?? 0 },
          { label: "Unique visitors", value: report?.uniqueVisitors ?? 0 },
          { label: "Sessions", value: report?.sessions ?? 0 },
          { label: "Pages per session", value: report?.pagesPerSession ?? 0 },
        ].map((metric) => <article key={metric.label} className="rounded-xl border border-stone-200/80 bg-white p-5 shadow-sm"><p className="text-sm font-medium text-stone-600">{metric.label}</p><p className="mt-3 text-3xl font-semibold tracking-tight text-emerald-950">{loading ? "—" : typeof metric.value === "number" && metric.label === "Pages per session" ? metric.value.toFixed(1) : numberFormat.format(metric.value)}</p><p className="mt-2 text-xs text-stone-500">{report?.days ?? days}-day report</p></article>)}
      </div>

      <section className="rounded-xl border border-stone-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#a87923]">Daily visits</p><h3 className="mt-2 text-lg font-semibold text-emerald-950">Page views over time</h3></div><span className="text-xs text-stone-500">UTC dates</span></div>
        {report?.daily.length ? <div className="mt-5 flex h-40 items-end gap-1 overflow-x-auto border-b border-stone-200 pb-0.5" role="img" aria-label={`Daily page views for the last ${days} days`}>
          {report.daily.map((row) => <div key={row.day} title={`${row.day}: ${numberFormat.format(row.views)} views`} className="group flex h-full min-w-1 flex-1 items-end"><div className="w-full rounded-t-sm bg-emerald-700/80 transition-colors group-hover:bg-emerald-900" style={{ height: `${Math.max(2, (row.views / maxDaily) * 100)}%` }} /></div>)}
        </div> : <p className="mt-5 rounded-lg bg-stone-50 p-5 text-sm text-stone-500">Daily activity will appear here after the first visit.</p>}
        <div className="mt-2 flex justify-between text-[11px] text-stone-400"><span>{days} days ago</span><span>Today</span></div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <StatList title="Traffic source" rows={report?.sources ?? []} emptyText="No referral or campaign sources yet." />
        <StatList title="Referring platforms and domains" rows={report?.referrers ?? []} emptyText="Referring sites will appear here when available." />
        <StatList title="Top pages" rows={report?.pages ?? []} emptyText="Popular pages will appear here after visits are recorded." />
        <StatList title="Countries" rows={report?.countries ?? []} emptyText="Country data will appear when the hosting provider supplies a country header." />
        <StatList title="Cities and locations" rows={report?.locations ?? []} emptyText="City data will appear when the hosting provider supplies a city header." />
        <StatList title="Search terms" rows={report?.searchTerms ?? []} emptyText="Search engines often hide organic search terms. Available terms will appear here; Google Search Console is needed for complete Google query reports." />
        <StatList title="Devices" rows={report?.devices ?? []} emptyText="Device types will appear after visits are recorded." />
      </div>

      <section className="rounded-xl border border-stone-200/80 bg-white p-5 shadow-sm sm:p-6">
        <h3 className="text-base font-semibold text-emerald-950">Campaign links</h3>
        <p className="mt-2 text-sm leading-6 text-stone-600">Use campaign tags in links you share to identify which promotion brought visitors. For example: <code className="break-all rounded bg-stone-100 px-1.5 py-1 text-xs">?utm_source=facebook&amp;utm_medium=social&amp;utm_campaign=tabinago_launch</code></p>
        {report?.campaigns.length ? <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[540px] text-left text-sm"><thead><tr className="border-b border-stone-200 text-xs uppercase tracking-wide text-stone-500"><th className="py-2 pr-3">Campaign</th><th className="py-2 pr-3">Source</th><th className="py-2 pr-3">Medium</th><th className="py-2 text-right">Views</th></tr></thead><tbody>{report.campaigns.map((campaign) => <tr key={`${campaign.name}:${campaign.source}:${campaign.medium}`} className="border-b border-stone-100 last:border-0"><td className="py-3 pr-3 font-medium text-emerald-950">{campaign.name}</td><td className="py-3 pr-3 text-stone-600">{campaign.source}</td><td className="py-3 pr-3 text-stone-600">{campaign.medium}</td><td className="py-3 text-right font-semibold tabular-nums text-emerald-950">{numberFormat.format(campaign.views)}</td></tr>)}</tbody></table></div> : <p className="mt-3 text-sm text-stone-500">Tagged campaign results will appear here.</p>}
      </section>

      <p className="text-xs leading-5 text-stone-500">Analytics stores page visits and a hashed, browser-generated visitor ID. It does not store IP addresses. Country and city reports depend on location headers provided by the hosting service. Search engines may hide query terms, so keyword coverage is limited.</p>
    </section>
  );
}
