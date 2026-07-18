"use client";

import { useState, useRef, FormEvent } from "react";
import CapabilitiesExplorer from "./CapabilitiesExplorer";

interface SearchResult {
  can_answer: boolean;
  matched_capability: string | null;
  output_form: string;
  data_needed: string[];
  why_it_matters: string;
}

const MAX_QUERY_LENGTH = 500;

export default function Home() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [explorerOpen, setExplorerOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setHasSearched(true);

    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "The search request failed. Please try again."
        );
      }

      setResult(data as SearchResult);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col items-center px-5">
      {/* Trigger: opens the capabilities explorer overlay (search state stays intact) */}
      <button
        ref={triggerRef}
        onClick={() => setExplorerOpen(true)}
        className="fixed right-4 top-4 z-40 rounded-full border border-stone-200 bg-white/80 px-4 py-2 text-sm font-medium text-stone-700 shadow-sm backdrop-blur transition-colors hover:border-stone-300 hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
      >
        Show all AirPal capabilities
      </button>

      {/* Header / search — centered before first search, pinned to top after */}
      <section
        className={`flex w-full flex-col items-center transition-all ${
          hasSearched ? "pt-14 pb-6" : "min-h-screen justify-center"
        }`}
      >
        <h1 className="mb-2 text-center text-3xl font-semibold tracking-tight text-stone-900">
          AirPal Data Explorer
        </h1>
        <p className="mb-8 text-center text-sm text-stone-500">
          Ask what our airport-data platform can answer.
        </p>

        <form onSubmit={handleSubmit} className="w-full">
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={MAX_QUERY_LENGTH}
              placeholder="What are you looking for?"
              aria-label="Search AirPal capabilities"
              autoFocus
              className="w-full rounded-full border border-stone-200 bg-white py-4 pl-6 pr-14 text-base text-stone-900 shadow-sm outline-none transition placeholder:text-stone-400 focus:border-stone-400 focus:ring-4 focus:ring-stone-100"
            />
            <button
              type="submit"
              disabled={loading || query.trim().length === 0}
              aria-label="Submit search"
              className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-stone-900 text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-30"
            >
              {loading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              ) : (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Results */}
      <section className="w-full pb-24" aria-live="polite">
        {loading && (
          <div className="flex flex-col gap-3 py-8 text-center text-sm text-stone-500">
            <span className="mx-auto h-5 w-5 animate-spin rounded-full border-2 border-stone-200 border-t-stone-500" />
            Searching AirPal&rsquo;s capabilities&hellip;
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-700">
            {error}
          </div>
        )}

        {!loading && result && (
          <div className="flex flex-col gap-5">
            {/* 1. Can we answer this? */}
            <ResultCard label="Can we answer this?">
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${
                    result.can_answer
                      ? "bg-green-100 text-green-800"
                      : "bg-stone-200 text-stone-600"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      result.can_answer ? "bg-green-600" : "bg-stone-500"
                    }`}
                  />
                  {result.can_answer ? "Yes" : "No"}
                </span>
                {result.matched_capability && (
                  <span className="text-sm font-medium text-stone-700">
                    {result.matched_capability}
                  </span>
                )}
              </div>
            </ResultCard>

            {/* 2. What the output looks like */}
            {result.output_form && (
              <ResultCard label="What the output looks like">
                <p className="text-sm leading-relaxed text-stone-700">
                  {result.output_form}
                </p>
              </ResultCard>
            )}

            {/* 3. Data we'd need to collect */}
            {result.data_needed.length > 0 && (
              <ResultCard label="Data we’d need to collect">
                <ul className="flex flex-col gap-2">
                  {result.data_needed.map((item, i) => (
                    <li
                      key={i}
                      className="flex gap-2.5 text-sm leading-relaxed text-stone-700"
                    >
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-stone-400" />
                      {item}
                    </li>
                  ))}
                </ul>
              </ResultCard>
            )}

            {/* 4. Why this matters for the airport */}
            {result.why_it_matters && (
              <ResultCard label="Why this matters for the airport">
                <p className="text-sm leading-relaxed text-stone-700">
                  {result.why_it_matters}
                </p>
              </ResultCard>
            )}
          </div>
        )}
      </section>

      {/* Capabilities explorer overlay — search page stays mounted behind it */}
      {explorerOpen && (
        <CapabilitiesExplorer onClose={() => setExplorerOpen(false)} />
      )}
    </main>
  );
}

function ResultCard({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-stone-400">
        {label}
      </h2>
      {children}
    </div>
  );
}
