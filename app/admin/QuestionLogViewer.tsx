"use client";

import { useCallback, useEffect, useState } from "react";

// Type-only import: erased at build time, so no server code reaches the bundle.
import type { QuestionLogEntry } from "@/lib/question-log";
import {
  formatTime,
  StatGrid,
  ToolbarButton,
  downloadCsv,
} from "./ui";

/**
 * What visitors asked the AI search, and what answered them.
 *
 * The key gate, the tabs and sign-out live in AdminConsole; this component
 * assumes `adminKey` is already good and only loads and renders the log.
 */

const LIMIT = 1000;

type Filter = "all" | "unanswered" | "stretched";

const KIND_LABEL: Record<string, string> = {
  capability: "Capability",
  explainer: "Explainer",
  playbook: "Playbook",
  inventory: "Data inventory",
  none: "No match",
};

const CSV_COLUMNS: (keyof QuestionLogEntry & string)[] = [
  "ts",
  "conversation",
  "session",
  "turn",
  "question",
  "kind",
  "can_answer",
  "match_confidence",
  "matched_id",
  "matched",
  "ms",
];

export default function QuestionLogViewer({ adminKey }: { adminKey: string }) {
  const [entries, setEntries] = useState<QuestionLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/questions?limit=${LIMIT}`, {
        headers: { Authorization: `Bearer ${adminKey}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          typeof data?.error === "string" ? data.error : "Could not load the log."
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

  const unanswered = entries.filter((e) => !e.can_answer);
  // Since the agent became generous, most gaps no longer land in "unanswered" —
  // they land here, as a real capability that only half-answered the question.
  // This is now the list to read before a pitch review.
  const stretched = entries.filter(
    (e) => e.can_answer && e.match_confidence === "adjacent"
  );
  const shown =
    filter === "unanswered"
      ? unanswered
      : filter === "stretched"
        ? stretched
        : entries;
  const conversations = new Set(
    entries.map((e) => e.conversation ?? `solo:${e.ts}`)
  ).size;

  return (
    <>
      <div className="mt-8 flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-xl font-semibold text-stone-900">Question log</h1>
        <div className="flex items-center gap-2">
          <ToolbarButton onClick={() => void load()} disabled={loading}>
            {loading ? "Refreshing…" : "Refresh"}
          </ToolbarButton>
          <ToolbarButton
            onClick={() =>
              downloadCsv("airpal-questions.csv", CSV_COLUMNS, entries)
            }
            disabled={entries.length === 0}
          >
            Download CSV
          </ToolbarButton>
        </div>
      </div>

      {/* Summary. Unanswered and Stretched are the two that matter: each entry
          is either a gap in the matrix or a capability worth building. Stretched
          is the bigger list now — the agent answers partial matches rather than
          refusing them, so a half-covered question shows up there, not here. */}
      <StatGrid
        stats={[
          { label: "Questions", value: String(total) },
          { label: "Shown", value: String(entries.length) },
          { label: "Conversations", value: String(conversations) },
          {
            label: "Stretched",
            value: entries.length
              ? `${stretched.length} · ${Math.round(
                  (stretched.length / entries.length) * 100
                )}%`
              : "0",
            emphasise: stretched.length > 0,
          },
          {
            label: "Unanswered",
            value: entries.length
              ? `${unanswered.length} · ${Math.round(
                  (unanswered.length / entries.length) * 100
                )}%`
              : "0",
            emphasise: unanswered.length > 0,
          },
        ]}
      />

      <div className="mt-6 flex gap-2">
        {(["all", "stretched", "unanswered"] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
              filter === f
                ? "border-brand bg-brand text-white"
                : "border-stone-200 text-stone-600 hover:border-brand hover:text-brand"
            }`}
          >
            {f === "all"
              ? "All"
              : f === "stretched"
                ? `Stretched (${stretched.length})`
                : `Unanswered (${unanswered.length})`}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-[#FF3B30]">
          {error}
        </p>
      )}

      {shown.length === 0 ? (
        <p className="mt-10 text-sm text-stone-500">
          {entries.length === 0
            ? "Nothing logged yet. Questions appear here as they are asked."
            : filter === "stretched"
              ? "Nothing stretched — every question so far was answered by a capability that measures what was asked."
              : "No unanswered questions — everything asked so far matched a capability."}
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-xs uppercase tracking-wide text-stone-400">
                <th scope="col" className="py-2 pr-4 font-medium">
                  When
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  Question
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  Answered with
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((e, i) => (
                <tr
                  key={`${e.ts}-${i}`}
                  className="border-b border-stone-100 align-top"
                >
                  <td className="whitespace-nowrap py-3 pr-4 text-xs text-stone-400">
                    {formatTime(e.ts)}
                    {e.turn > 1 && (
                      <span className="ml-1.5 text-stone-300">
                        · turn {e.turn}
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-4 text-stone-900">{e.question}</td>
                  <td className="py-3 pr-4">
                    {e.can_answer ? (
                      <>
                        <span className="text-xs font-medium text-brand">
                          {KIND_LABEL[e.kind] ?? e.kind}
                        </span>
                        {e.match_confidence === "adjacent" && (
                          <span
                            className="ml-1.5 text-xs font-medium text-[#FF9500]"
                            title="The catalogue was stretched — this capability answered the question underneath, not the question as asked"
                          >
                            · stretched
                          </span>
                        )}
                        {e.matched && (
                          <span className="block text-stone-500">
                            {e.matched}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-xs font-medium text-[#FF9500]">
                        No match
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
