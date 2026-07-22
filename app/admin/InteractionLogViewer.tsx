"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

// Type-only: erased at build time, so no server code reaches the bundle.
import type { InteractionEvent, EventName, EventSource } from "@/lib/events";
// Value import — pulls data/matrix.json into this route's bundle, which is fine
// on an internal page and keeps value-area names in step with the catalogue
// rather than freezing whatever they were called when the event was written.
import { THEMES } from "@/lib/capabilities";
import {
  formatTime,
  StatGrid,
  ToolbarButton,
  Panel,
  RankBar,
  downloadCsv,
  rank,
} from "./ui";

/**
 * What visitors opened in the free-explore catalogue.
 *
 * The companion to the question log. That one shows what people asked; this
 * shows what they went and read — which value areas they self-identify with,
 * which capabilities hold attention, and which surface sent them there.
 *
 * The two share a `session` id, so clicking one here and reading the questions
 * with the same id gives a whole visit.
 */

const LIMIT = 2000;
const TOP_N = 12;

const NAME_LABEL: Record<EventName, string> = {
  explorer_open: "Opened the catalogue",
  theme_open: "Opened a value area",
  capability_view: "Read a capability",
  explainer_view: "Read an article",
};

const SOURCE_LABEL: Record<EventSource, string> = {
  nav: "Header button",
  browse: "Browsing the catalogue",
  search_match: "AI answer — the match",
  search_related: "AI answer — related pill",
  playbook_step: "Playbook step",
  inventory_highlight: "Data-inventory highlight",
  explainer_related: "Article — underpins",
};

const CSV_COLUMNS: (keyof InteractionEvent & string)[] = [
  "ts",
  "session",
  "name",
  "target",
  "label",
  "theme",
  "source",
];

export default function InteractionLogViewer({
  adminKey,
}: {
  adminKey: string;
}) {
  const [entries, setEntries] = useState<InteractionEvent[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Set by clicking a session chip in the feed — the point of having the id at
  // all is being able to read one visit end to end.
  const [sessionFilter, setSessionFilter] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/events?limit=${LIMIT}`, {
        headers: { Authorization: `Bearer ${adminKey}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Could not load the interaction log."
        );
      }
      setEntries(Array.isArray(data.entries) ? data.entries : []);
      setTotal(typeof data.total === "number" ? data.total : 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [adminKey]);

  useEffect(() => {
    void load();
  }, [load]);

  const themeName = useMemo(() => {
    const map = new Map(THEMES.map((t) => [t.id, t.name]));
    return (id: string) => map.get(id) ?? id;
  }, []);

  const stats = useMemo(() => {
    const capabilityViews = entries.filter((e) => e.name === "capability_view");
    const opens = entries.filter((e) => e.name === "explorer_open");
    const sessions = new Set(entries.map((e) => e.session)).size;

    // The bet in CLAUDE.md §3a: that a couple of quietly-listed related
    // capabilities give the reader somewhere to pivot to. This is the number
    // that says whether it happens.
    const fromRelated = capabilityViews.filter(
      (e) => e.source === "search_related"
    ).length;

    return {
      sessions,
      opens: opens.length,
      capabilityViews: capabilityViews.length,
      fromRelated,
      // Capabilities reached from anywhere in an AI answer.
      fromAnswer: capabilityViews.filter((e) =>
        [
          "search_match",
          "search_related",
          "playbook_step",
          "inventory_highlight",
        ].includes(e.source)
      ).length,
      capabilityViewList: capabilityViews,
    };
  }, [entries]);

  const topCapabilities = useMemo(
    () => rank(stats.capabilityViewList, (e) => e.label).slice(0, TOP_N),
    [stats.capabilityViewList]
  );

  // Value areas count both routes in: opening the tile, and reading any
  // capability that belongs to the theme however it was reached.
  const topThemes = useMemo(
    () =>
      rank(
        entries.filter(
          (e) => e.name === "theme_open" || e.name === "capability_view"
        ),
        (e) => e.theme
      ),
    [entries]
  );

  const topExplainers = useMemo(
    () =>
      rank(
        entries.filter((e) => e.name === "explainer_view"),
        (e) => e.label
      ),
    [entries]
  );

  const bySource = useMemo(
    () => rank(stats.capabilityViewList, (e) => e.source),
    [stats.capabilityViewList]
  );

  // The log is newest-first, which is right for scanning recent activity. But
  // pinned to one visit the useful reading is the journey in the order it
  // happened, so flip it then.
  const feed = sessionFilter
    ? entries.filter((e) => e.session === sessionFilter).reverse()
    : entries;

  const max = (rows: { count: number }[]) => rows[0]?.count ?? 0;

  return (
    <>
      <div className="mt-8 flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-xl font-semibold text-stone-900">
          Interaction log
        </h1>
        <div className="flex items-center gap-2">
          <ToolbarButton onClick={() => void load()} disabled={loading}>
            {loading ? "Refreshing…" : "Refresh"}
          </ToolbarButton>
          <ToolbarButton
            onClick={() =>
              downloadCsv("airpal-interactions.csv", CSV_COLUMNS, entries)
            }
            disabled={entries.length === 0}
          >
            Download CSV
          </ToolbarButton>
        </div>
      </div>

      <StatGrid
        stats={[
          { label: "Events", value: String(total) },
          { label: "Shown", value: String(entries.length) },
          { label: "Visits", value: String(stats.sessions) },
          { label: "Catalogue opens", value: String(stats.opens) },
          {
            label: "Capabilities read",
            value: String(stats.capabilityViews),
          },
        ]}
      />

      {error && (
        <p role="alert" className="mt-4 text-sm text-[#FF3B30]">
          {error}
        </p>
      )}

      {entries.length === 0 ? (
        <p className="mt-10 text-sm text-stone-500">
          {loading
            ? "Loading…"
            : "Nothing logged yet. Interactions appear here as visitors open value areas and read capabilities."}
        </p>
      ) : (
        <>
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <Panel
              title="Most-read capabilities"
              hint={`Top ${TOP_N} of the ${stats.capabilityViews} reads shown.`}
            >
              <ul>
                {topCapabilities.map((r) => (
                  <RankBar
                    key={r.key}
                    label={r.key}
                    count={r.count}
                    max={max(topCapabilities)}
                  />
                ))}
              </ul>
            </Panel>

            <Panel
              title="Value areas"
              hint="Tile opened, plus every capability read inside the area."
            >
              <ul>
                {topThemes.map((r) => (
                  <RankBar
                    key={r.key}
                    label={themeName(r.key)}
                    count={r.count}
                    max={max(topThemes)}
                  />
                ))}
              </ul>
            </Panel>

            <Panel
              title="How they got to a capability"
              hint={`${stats.fromAnswer} of ${stats.capabilityViews} reads came from an AI answer, ${stats.fromRelated} of them from a related pill.`}
            >
              <ul>
                {bySource.map((r) => (
                  <RankBar
                    key={r.key}
                    label={SOURCE_LABEL[r.key as EventSource] ?? r.key}
                    count={r.count}
                    max={max(bySource)}
                  />
                ))}
              </ul>
            </Panel>

            <Panel
              title="Articles read"
              hint="Which credibility questions people go looking for."
            >
              {topExplainers.length === 0 ? (
                <p className="text-sm text-stone-500">
                  No articles opened yet.
                </p>
              ) : (
                <ul>
                  {topExplainers.map((r) => (
                    <RankBar
                      key={r.key}
                      label={r.key}
                      count={r.count}
                      max={max(topExplainers)}
                    />
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <div className="mt-8 flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-sm font-semibold text-stone-900">
              Raw feed
              {sessionFilter && (
                <span className="ml-2 font-normal text-stone-400">
                  one visit · {feed.length} events
                </span>
              )}
            </h2>
            {sessionFilter && (
              <ToolbarButton onClick={() => setSessionFilter(null)}>
                Show all visits
              </ToolbarButton>
            )}
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-xs uppercase tracking-wide text-stone-400">
                  <th scope="col" className="py-2 pr-4 font-medium">
                    When
                  </th>
                  <th scope="col" className="py-2 pr-4 font-medium">
                    What
                  </th>
                  <th scope="col" className="py-2 pr-4 font-medium">
                    From
                  </th>
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Visit
                  </th>
                </tr>
              </thead>
              <tbody>
                {feed.map((e, i) => (
                  <tr
                    key={`${e.ts}-${i}`}
                    className="border-b border-stone-100 align-top"
                  >
                    <td className="whitespace-nowrap py-3 pr-4 text-xs text-stone-400">
                      {formatTime(e.ts)}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="text-xs font-medium text-brand">
                        {NAME_LABEL[e.name] ?? e.name}
                      </span>
                      {e.label && (
                        <span className="block text-stone-900">{e.label}</span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-xs text-stone-500">
                      {SOURCE_LABEL[e.source] ?? e.source}
                    </td>
                    <td className="py-3 pr-4">
                      {/* Clicking pins the feed to one visit, so a journey can
                          be read in order rather than interleaved with others. */}
                      <button
                        onClick={() => setSessionFilter(e.session)}
                        title="Show only this visit"
                        className="rounded font-mono text-xs text-stone-400 transition-colors hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                      >
                        {e.session.slice(0, 8)}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
