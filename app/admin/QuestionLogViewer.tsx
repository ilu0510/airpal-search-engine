"use client";

import { useCallback, useEffect, useState, FormEvent } from "react";

// Type-only import: erased at build time, so no server code reaches the bundle.
import type { QuestionLogEntry } from "@/lib/question-log";

/**
 * Internal viewer for the question log. Deliberately plain — this is a working
 * tool for the AirPal team, not part of the pitch surface, so it borrows the
 * palette but none of the polish budget.
 *
 * The admin key is held in sessionStorage (cleared when the tab closes) and sent
 * as a bearer token. It is never baked into the bundle.
 */

const KEY_STORAGE = "airpal.questionsKey";
const LIMIT = 1000;

type Filter = "all" | "unanswered";

const KIND_LABEL: Record<string, string> = {
  capability: "Capability",
  explainer: "Explainer",
  playbook: "Playbook",
  inventory: "Data inventory",
  none: "No match",
};

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const CSV_COLUMNS: (keyof QuestionLogEntry)[] = [
  "ts",
  "conversation",
  "turn",
  "question",
  "kind",
  "can_answer",
  "matched_id",
  "matched",
  "ms",
];

function downloadCsv(entries: QuestionLogEntry[]) {
  const cell = (v: unknown) =>
    `"${(v === null || v === undefined ? "" : String(v)).replace(/"/g, '""')}"`;
  const csv = `﻿${CSV_COLUMNS.join(",")}\n${entries
    .map((e) => CSV_COLUMNS.map((c) => cell(e[c])).join(","))
    .join("\n")}\n`;

  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" })
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "airpal-questions.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function QuestionLogViewer() {
  const [key, setKey] = useState("");
  const [authed, setAuthed] = useState(false);
  const [entries, setEntries] = useState<QuestionLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");

  const load = useCallback(async (adminKey: string) => {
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
      setAuthed(true);
      sessionStorage.setItem(KEY_STORAGE, adminKey);
    } catch (err) {
      setAuthed(false);
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Reuse a key from earlier in this tab session.
  useEffect(() => {
    const saved = sessionStorage.getItem(KEY_STORAGE);
    if (saved) {
      setKey(saved);
      void load(saved);
    }
  }, [load]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (key.trim()) void load(key.trim());
  }

  function signOut() {
    sessionStorage.removeItem(KEY_STORAGE);
    setKey("");
    setAuthed(false);
    setEntries([]);
    setTotal(0);
    setError(null);
  }

  const unanswered = entries.filter((e) => !e.can_answer);
  const shown = filter === "unanswered" ? unanswered : entries;
  const conversations = new Set(
    entries.map((e) => e.conversation ?? `solo:${e.ts}`)
  ).size;

  // --- Key gate ------------------------------------------------------------
  if (!authed) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5">
        <h1 className="text-xl font-semibold text-stone-900">Question log</h1>
        <p className="mt-1.5 text-sm text-stone-500">
          Internal. Enter the admin key to read what has been asked.
        </p>
        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3">
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="Admin key"
            aria-label="Admin key"
            autoComplete="off"
            className="w-full rounded-lg border border-stone-200 px-3.5 py-2.5 text-sm text-stone-900 outline-none transition-colors placeholder:text-stone-400 focus:border-brand focus-visible:ring-2 focus-visible:ring-brand/30"
          />
          <button
            type="submit"
            disabled={loading || !key.trim()}
            className="rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-40"
          >
            {loading ? "Checking…" : "Open log"}
          </button>
          {error && (
            <p role="alert" className="text-sm text-[#FF3B30]">
              {error}
            </p>
          )}
        </form>
      </main>
    );
  }

  // --- Log -----------------------------------------------------------------
  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-xl font-semibold text-stone-900">Question log</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => void load(key)}
            disabled={loading}
            className="rounded-lg border border-stone-200 px-3 py-1.5 text-sm text-stone-600 transition-colors hover:border-brand hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-40"
          >
            {loading ? "Refreshing…" : "Refresh"}
          </button>
          <button
            onClick={() => downloadCsv(entries)}
            disabled={entries.length === 0}
            className="rounded-lg border border-stone-200 px-3 py-1.5 text-sm text-stone-600 transition-colors hover:border-brand hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-40"
          >
            Download CSV
          </button>
          <button
            onClick={signOut}
            className="rounded-lg px-3 py-1.5 text-sm text-stone-400 transition-colors hover:text-stone-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Sign out
          </button>
        </div>
      </div>

      {/* Summary. The unanswered count is the number that matters: each one is
          either a gap in the matrix or a capability worth building. */}
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Questions", value: String(total) },
          { label: "Shown", value: String(entries.length) },
          { label: "Conversations", value: String(conversations) },
          {
            label: "Unanswered",
            value: entries.length
              ? `${unanswered.length} · ${Math.round(
                  (unanswered.length / entries.length) * 100
                )}%`
              : "0",
            emphasise: unanswered.length > 0,
          },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-xl border border-stone-200 bg-white px-4 py-3"
          >
            <dt className="text-xs font-medium uppercase tracking-wide text-stone-400">
              {s.label}
            </dt>
            <dd
              className={`mt-1 text-lg font-semibold ${
                s.emphasise ? "text-[#FF9500]" : "text-stone-900"
              }`}
            >
              {s.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 flex gap-2">
        {(["all", "unanswered"] as Filter[]).map((f) => (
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
            {f === "all" ? "All" : `Unanswered (${unanswered.length})`}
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
    </main>
  );
}
