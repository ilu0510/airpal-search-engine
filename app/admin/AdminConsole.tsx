"use client";

import { useCallback, useEffect, useState, FormEvent } from "react";

import QuestionLogViewer from "./QuestionLogViewer";
import InteractionLogViewer from "./InteractionLogViewer";

/**
 * The internal console: one key gate, two logs.
 *
 * `Questions` is what visitors asked the AI. `Interactions` is what they opened
 * in the free-explore catalogue. They share a `session` id, so a visit can be
 * read across both.
 *
 * The admin key is held in sessionStorage (cleared when the tab closes) and sent
 * as a bearer token. It is never baked into the bundle.
 */

const KEY_STORAGE = "airpal.questionsKey";

type Tab = "questions" | "interactions";

const TABS: { id: Tab; label: string }[] = [
  { id: "questions", label: "Questions" },
  { id: "interactions", label: "Interactions" },
];

export default function AdminConsole() {
  const [key, setKey] = useState("");
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("questions");

  // Validate the key once, here, so a wrong key surfaces on the gate rather than
  // as an error inside whichever tab happens to be open. The viewers then load
  // their own data and can assume the key is good.
  const check = useCallback(async (adminKey: string) => {
    setChecking(true);
    setError(null);
    try {
      const res = await fetch("/api/questions?limit=1", {
        headers: { Authorization: `Bearer ${adminKey}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(
          typeof data?.error === "string" ? data.error : "Could not sign in."
        );
      }
      setAuthed(true);
      sessionStorage.setItem(KEY_STORAGE, adminKey);
    } catch (err) {
      setAuthed(false);
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setChecking(false);
    }
  }, []);

  // Reuse a key from earlier in this tab session.
  useEffect(() => {
    const saved = sessionStorage.getItem(KEY_STORAGE);
    if (saved) {
      setKey(saved);
      void check(saved);
    }
  }, [check]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (key.trim()) void check(key.trim());
  }

  function signOut() {
    sessionStorage.removeItem(KEY_STORAGE);
    setKey("");
    setAuthed(false);
    setError(null);
  }

  // --- Key gate ------------------------------------------------------------
  if (!authed) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5">
        <h1 className="text-xl font-semibold text-stone-900">
          AirPal Data Analytics — internal
        </h1>
        <p className="mt-1.5 text-sm text-stone-500">
          Enter the admin key to read what has been asked and what has been
          explored.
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
            disabled={checking || !key.trim()}
            className="rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-40"
          >
            {checking ? "Checking…" : "Open"}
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

  // --- Console -------------------------------------------------------------
  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Log"
          className="flex gap-1 rounded-lg bg-stone-100 p-1"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                tab === t.id
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-500 hover:text-stone-900"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button
          onClick={signOut}
          className="rounded-lg px-3 py-1.5 text-sm text-stone-400 transition-colors hover:text-stone-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          Sign out
        </button>
      </div>

      {tab === "questions" ? (
        <QuestionLogViewer adminKey={key} />
      ) : (
        <InteractionLogViewer adminKey={key} />
      )}
    </main>
  );
}
