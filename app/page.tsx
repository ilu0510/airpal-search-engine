"use client";

import { useEffect, useRef, useState, FormEvent, KeyboardEvent } from "react";
import CapabilitiesExplorer from "./CapabilitiesExplorer";
import WelcomeModal from "./WelcomeModal";
import AirPalLogo from "./AirPalLogo";
import { track, sessionId, type EventSource } from "@/lib/track";

// Type-only import: erased at build time, so this pulls no data into the bundle.
import type { Readiness, Inventory } from "@/lib/capabilities";

/**
 * Opens the explorer, optionally straight to one capability, and records which
 * surface sent the visitor there. Every route into the catalogue goes through
 * this, so `source` is never guessed after the fact.
 */
type OpenExplorer = (id: string | undefined, source: EventSource) => void;

interface RelatedCapability {
  id: string;
  name: string;
}

type AnswerKind = "capability" | "explainer" | "playbook" | "inventory" | "none";

/**
 * Whether the matched capability measures what was asked ("direct") or is the
 * nearest real read on it ("adjacent"). Both are affirmative answers — the agent
 * is deliberately generous, and only the badge differs.
 */
type MatchConfidence = "direct" | "adjacent";

interface ExplainerPayload {
  id: string;
  title: string;
  summary: string;
  body: string;
}

interface PlaybookStepPayload {
  id: string;
  name: string;
  why: string;
  readiness: Readiness;
}

interface PlaybookPayload {
  id: string;
  title: string;
  question: string;
  steps: PlaybookStepPayload[];
}

/** Mirrors the route's response shape — keep the two in sync. */
interface SearchResult {
  kind: AnswerKind;
  can_answer: boolean;
  match_confidence: MatchConfidence;
  matched_id: string | null;
  matched_capability: string | null;
  output_form: string;
  data_needed: string[];
  /** Illustrative worked scenarios — invented figures, must be labelled as such. */
  examples: string[];
  why_it_matters: string;
  related: RelatedCapability[];
  readiness: Readiness | null;
  explainer: ExplainerPayload | null;
  playbook: PlaybookPayload | null;
  inventory: Inventory | null;
}

type Turn =
  | { role: "user"; text: string }
  | { role: "assistant"; result: SearchResult };

const WELCOME_SEEN_KEY = "airpal-welcome-seen";

const MAX_WORDS = 500;
const MAX_CHARS = 8000; // safety backstop for the textarea and server

// Capability-enquiry voice, NOT operational queries: this tool sells what AirPal
// could measure and holds no real airport data, so a pill must never imply it
// will return numbers about the viewer's own estate.
// Now one per ANSWER KIND rather than one per value area — capability, explainer,
// inventory, playbook — because the value areas are already on show in the
// explorer, whereas the other three kinds are invisible until someone happens to
// ask for them. Keep them specific: broad category questions ("passenger
// movement") don't match a single capability and the model correctly declines.
const STARTER_PROMPTS = [
  "What can you tell me about tenant performance?",
  "How do you actually track where passengers walk?",
  "We only have till data — what could you tell us?",
  "Where would I start to raise retail revenue?",
];

function countWords(s: string): number {
  const t = s.trim();
  return t ? t.split(/\s+/).length : 0;
}

// Compact recap sent back to the model as the assistant's prior turn, so
// follow-up questions have context without replaying the full JSON.
function recap(r: SearchResult): string {
  if (!r.can_answer) {
    return `No AirPal capability matched. ${r.why_it_matters}`.trim();
  }
  switch (r.kind) {
    case "explainer":
      return `Explained "${r.explainer?.title}". ${r.explainer?.summary ?? ""}`.trim();
    case "playbook":
      return `Suggested the "${r.playbook?.title}" sequence: ${r.playbook?.steps
        .map((s) => s.name)
        .join("; ")}.`;
    case "inventory":
      return `Assessed their data position: ${r.inventory?.unlocked} of ${r.inventory?.total} capabilities reachable.`;
    default:
      return `Surfaced capability: ${r.matched_capability}. ${r.output_form}`.trim();
  }
}

export default function Home() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [explorerOpen, setExplorerOpen] = useState(false);
  const [explorerCapabilityId, setExplorerCapabilityId] = useState<
    string | null
  >(null);

  // First-visit welcome. Starts closed and is opened from an effect, never from
  // render: reading storage during render would differ between the server and
  // the client and flash the modal on every hydration.
  //
  // `localStorage` — not the in-memory `session` id the logs use — because this
  // is a dismissal the visitor made and would expect to stick past a refresh.
  // It stores a preference, not an identifier, so it leaves the "no visitor
  // identifier" promise in lib/track.ts and the privacy explainer intact.
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  useEffect(() => {
    try {
      if (!localStorage.getItem(WELCOME_SEEN_KEY)) setWelcomeOpen(true);
    } catch {
      // Private mode or blocked storage: show it. A repeated modal is a far
      // smaller failure than never setting the expectation at all.
      setWelcomeOpen(true);
    }
  }, []);

  function dismissWelcome() {
    setWelcomeOpen(false);
    try {
      localStorage.setItem(WELCOME_SEEN_KEY, "1");
    } catch {
      // Nothing to do — it reappears next load, which is acceptable.
    }
  }

  const bottomRef = useRef<HTMLDivElement>(null);
  const started = turns.length > 0;

  // A random id for this thread, sent with every question so the server-side
  // question log can group follow-ups together. Minted lazily on first send
  // (never during render, which would differ between server and client) and
  // cleared by "new chat". It identifies the conversation, never the visitor.
  const conversationRef = useRef<string | null>(null);
  function conversationId(): string {
    if (!conversationRef.current) {
      conversationRef.current =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    }
    return conversationRef.current;
  }

  // Keep the latest turn in view as the conversation grows.
  useEffect(() => {
    if (started) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns, loading, started]);

  // Measure the sticky composer bar so the thread reserves exactly enough space
  // beneath it — the composer grows upward as the user types (up to 5 lines).
  const barRef = useRef<HTMLDivElement>(null);
  const [barHeight, setBarHeight] = useState(96);
  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const update = () => setBarHeight(el.offsetHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [started]);

  const openExplorer: OpenExplorer = (capabilityId, source) => {
    // Recorded here rather than inside the explorer because only this side knows
    // which surface was clicked. The explorer deliberately does not re-record
    // the capability it opens on — that would double-count every deep link.
    track("explorer_open", { source });
    if (capabilityId) track("capability_view", { target: capabilityId, source });

    setExplorerCapabilityId(capabilityId ?? null);
    setExplorerOpen(true);
  };

  const wordCount = countWords(input);
  const overLimit = wordCount > MAX_WORDS;

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading || countWords(trimmed) > MAX_WORDS) return;

    // Build the model conversation from prior turns + this question.
    const apiMessages = [
      ...turns.map((t) =>
        t.role === "user"
          ? { role: "user" as const, content: t.text }
          : { role: "assistant" as const, content: recap(t.result) }
      ),
      { role: "user" as const, content: trimmed },
    ];

    setTurns((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: apiMessages,
          conversationId: conversationId(),
          // Same id the interaction log uses, so this question can be read
          // alongside whatever the visitor browsed in the same sitting.
          session: sessionId(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "The request failed. Please try again."
        );
      }
      setTurns((prev) => [...prev, { role: "assistant", result: data }]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    send(input);
  }

  function startNew() {
    setTurns([]);
    setInput("");
    setError(null);
    conversationRef.current = null; // next question starts a new thread in the log
  }

  return (
    <main className="relative mx-auto flex min-h-screen w-full max-w-2xl flex-col px-5">
      {/* Trigger: opens the capabilities explorer overview */}
      <button
        onClick={() => openExplorer(undefined, "nav")}
        aria-label="Explore all capabilities"
        className="fixed right-4 top-4 z-40 inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white/80 px-3 py-2 text-sm font-medium text-stone-700 shadow-sm backdrop-blur transition-colors hover:border-brand hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:px-4"
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
        {/* Label hides on phones so the two fixed buttons can't collide */}
        <span className="hidden sm:inline">Explore all capabilities</span>
      </button>

      {/* New search: clears the conversation and returns to the hero */}
      {started && (
        <button
          onClick={startNew}
          aria-label="New search"
          className="fixed left-4 top-4 z-40 inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white/80 px-3 py-2 text-sm font-medium text-stone-700 shadow-sm backdrop-blur transition-colors hover:border-brand hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:px-4"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          {/* Label hides on phones so the two fixed buttons can't collide */}
          <span className="hidden sm:inline">New search</span>
        </button>
      )}

      {!started ? (
        // -------- Empty state: centered hero + composer --------
        <section className="flex min-h-screen flex-col items-center justify-center">
          <h1 className="mb-2 text-center">
            {/* Hero size knob — one clamp() controls logo + text together */}
            <BrandLockup className="text-[clamp(1.2rem,0.8rem+2vw,3rem)]" />
          </h1>
          <p className="mb-8 text-center text-sm text-stone-500">
            Ask what our airport-data platform can answer.
          </p>
          <Composer
            value={input}
            onChange={setInput}
            onSubmit={handleSubmit}
            loading={loading}
            overLimit={overLimit}
            autoFocus
          />
          <ComposerFooter wordCount={wordCount} overLimit={overLimit} />

          {/* Suggested starter prompts */}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {STARTER_PROMPTS.map((p) => (
              <button
                key={p}
                onClick={() => send(p)}
                disabled={loading}
                className="rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-sm text-stone-600 shadow-sm transition-colors hover:border-brand hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50"
              >
                {p}
              </button>
            ))}
          </div>
        </section>
      ) : (
        // -------- Conversation --------
        <>
          <div className="pt-16" style={{ paddingBottom: barHeight + 24 }}>
            <h1 className="mb-6 text-center">
              {/* Conversation-header size knob (smaller than the hero) */}
              <BrandLockup className="text-[clamp(0.95rem,0.8rem+0.6vw,2rem)]" />
            </h1>

            <div className="flex flex-col gap-6" aria-live="polite">
              {turns.map((t, i) =>
                t.role === "user" ? (
                  <UserBubble key={i} text={t.text} />
                ) : (
                  <AssistantAnswer
                    key={i}
                    result={t.result}
                    onOpen={openExplorer}
                  />
                )
              )}

              {loading && (
                <div className="flex items-center gap-3 text-sm text-stone-500">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-stone-200 border-t-brand" />
                  Searching AirPal&rsquo;s capabilities&hellip;
                </div>
              )}

              {error && (
                <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
                  {error}
                </div>
              )}
            </div>
            <div ref={bottomRef} />
          </div>

          {/* Sticky composer */}
          <div
            ref={barRef}
            className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-stone-50 via-stone-50 to-transparent pt-6"
          >
            <div className="mx-auto w-full max-w-2xl px-5 pb-5">
              <Composer
                value={input}
                onChange={setInput}
                onSubmit={handleSubmit}
                loading={loading}
                overLimit={overLimit}
                autoFocus
              />
              <ComposerFooter wordCount={wordCount} overLimit={overLimit} />
            </div>
          </div>
        </>
      )}

      {welcomeOpen && <WelcomeModal onClose={dismissWelcome} />}

      {explorerOpen && (
        <CapabilitiesExplorer
          onClose={() => setExplorerOpen(false)}
          initialCapabilityId={explorerCapabilityId ?? undefined}
        />
      )}
    </main>
  );
}

// ---------------------------------------------------------------------------
// Components
// ---------------------------------------------------------------------------
const MAX_LINES = 5;

function Composer({
  value,
  onChange,
  onSubmit,
  loading,
  overLimit,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: (e: FormEvent) => void;
  loading: boolean;
  overLimit?: boolean;
  autoFocus?: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  // Grow the textarea to fit its content, up to MAX_LINES, then scroll.
  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    const resize = () => {
      ta.style.height = "auto";
      const cs = window.getComputedStyle(ta);
      const lineHeight = parseFloat(cs.lineHeight) || 24;
      const padding =
        parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      const border =
        parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
      const maxHeight = lineHeight * MAX_LINES + padding + border;
      const needed = ta.scrollHeight + border;
      ta.style.height = `${Math.min(needed, maxHeight)}px`;
      ta.style.overflowY = needed > maxHeight ? "auto" : "hidden";
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [value]);

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter sends; Shift+Enter inserts a new line.
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      formRef.current?.requestSubmit();
    }
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="w-full">
      {/* Claude-style composer: softly-rounded bordered box, text on top,
          send button as a rounded square in the bottom-right. */}
      <div className="relative rounded-2xl border border-stone-200 bg-white shadow-sm transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10">
        <textarea
          ref={taRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={MAX_CHARS}
          placeholder="What are you looking for?"
          aria-label="Ask AirPal Data Analytics"
          autoFocus={autoFocus}
          className="block w-full resize-none overflow-hidden rounded-2xl bg-transparent px-4 pb-12 pt-3.5 text-base leading-6 text-brand-ink outline-none placeholder:text-stone-400"
        />
        <button
          type="submit"
          disabled={loading || value.trim().length === 0 || overLimit}
          aria-label="Send"
          className="absolute bottom-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white transition hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-30"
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
              <line x1="12" y1="19" x2="12" y2="5" />
              <polyline points="5 12 12 5 19 12" />
            </svg>
          )}
        </button>
      </div>
    </form>
  );
}

/**
 * Brand lockup: [AirPal wordmark] Data Analytics, always on one line.
 *
 * SIZING — the wrapper's font-size (passed in via `className`) is the master and
 * everything below is expressed in `em`, so the whole lockup scales with the
 * clamp() at every viewport width.
 *
 * FLUSH ALIGNMENT — `em` is the font-SIZE, not the letter height: Nunito's
 * capitals are ~0.70em tall, the rest being ascender/descender space. So the
 * wordmark is set to `0.7em` to match the cap height of "Data Analytics", and
 * `items-baseline` sits it on the same baseline (the SVG's glyphs rest on the
 * bottom edge of its viewBox, so its bottom edge IS its baseline). Result: the
 * mark and the text read as one flush line.
 *
 * Nudge `h-[0.7em]` up/down to fine-tune the optical match.
 */
function BrandLockup({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-baseline gap-[0.4em] whitespace-nowrap font-bold tracking-tight text-brand-ink ${className}`}
    >
      <AirPalLogo className="h-[0.7em] w-auto shrink-0 text-brand" />
      <span>Data Analytics</span>
    </span>
  );
}

function ComposerFooter({
  wordCount,
  overLimit,
}: {
  wordCount: number;
  overLimit: boolean;
}) {
  return (
    <div className="mt-2 px-1">
      <div className="flex items-center justify-end gap-3 text-xs text-stone-400">
        {wordCount > 0 && (
          <span className={overLimit ? "font-medium text-red-500" : ""}>
            {wordCount} / {MAX_WORDS} words
          </span>
        )}
      </div>
      <p className="mt-1.5 text-center text-[11px] text-stone-400">
        AirPal answers only from its verified capability catalogue — it never
        invents features.
      </p>
    </div>
  );
}

function UserBubble({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] rounded-2xl rounded-br-md bg-brand px-4 py-2.5 text-sm leading-relaxed text-white">
        {text}
      </div>
    </div>
  );
}

const CARD = "rounded-2xl border border-stone-200 bg-white p-5 shadow-sm";

/** Dispatches on the kind of answer the route resolved. */
function AssistantAnswer({
  result,
  onOpen,
}: {
  result: SearchResult;
  onOpen: OpenExplorer;
}) {
  if (!result.can_answer) return <NoMatchAnswer result={result} onOpen={onOpen} />;
  if (result.explainer) return <ExplainerAnswer result={result} onOpen={onOpen} />;
  if (result.playbook) return <PlaybookAnswer result={result} onOpen={onOpen} />;
  if (result.inventory) return <InventoryAnswer result={result} onOpen={onOpen} />;
  return <CapabilityAnswer result={result} onOpen={onOpen} />;
}

/**
 * Both states are a yes — this is a pre-sales tool, and a question the catalogue
 * only half-covers still gets an answer rather than a refusal.
 *
 * The two are distinguished because they are not the same promise. "We can
 * measure this" means the capability measures the thing that was asked about.
 * "We can get at this" means it answers the question underneath — the closest
 * real read, which is often what a buyer actually needs. Collapsing them into
 * one green badge would be more positive and less true: an evaluator who later
 * finds the capability doesn't do what the badge implied loses trust in the
 * other 82 as well.
 *
 * To make both read identically, return the green branch for either confidence.
 */
function MatchBadge({ confidence }: { confidence: MatchConfidence }) {
  if (confidence === "adjacent") {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-sm font-medium text-brand"
        title="The closest capability to what was asked — see what it measures below"
      >
        <span className="h-2 w-2 rounded-full bg-brand" />
        We can get at this
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-800">
      <span className="h-2 w-2 rounded-full bg-green-600" />
      We can measure this
    </span>
  );
}

/**
 * What the airport has to do before a capability can run. Day-one is the only
 * one worth colouring positively — the rest are neutral statements of work, not
 * warnings, so they stay quiet.
 */
function ReadinessBadge({ readiness }: { readiness: Readiness }) {
  const tone =
    readiness.tier === "app"
      ? "bg-green-100 text-green-800"
      : readiness.tier === "feed"
        ? "bg-amber-100 text-amber-800"
        : readiness.tier === "beacons"
          ? "bg-brand/10 text-brand"
          : "bg-stone-100 text-stone-600";

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${tone}`}
      title={readiness.ask}
    >
      {readiness.label}
    </span>
  );
}

function NoMatchAnswer({
  result,
  onOpen,
}: {
  result: SearchResult;
  onOpen: OpenExplorer;
}) {
  return (
    <div className={CARD}>
      {/* Reserved for questions with no relationship to passengers, terminals,
          tenants, timing or spend — payroll, maintenance, the weather. Anything
          the catalogue half-covers now returns a capability with an "adjacent"
          match instead, so reaching this card is rare and means what it says. */}
      <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-stone-200 px-3 py-1 text-sm font-medium text-stone-600">
        <span className="h-2 w-2 rounded-full bg-stone-500" />
        Outside what AirPal measures
      </div>
      <p className="text-sm leading-relaxed text-stone-700">
        {result.why_it_matters}
      </p>

      {/* The nearest real capabilities, resolved server-side from ids the model
          chose. Previously a no-match was a dead end whose only route onward was
          the whole catalogue; now it lands the reader on the closest thing that
          does exist. */}
      {result.related.length > 0 && (
        <InfoBlock label="Closest capabilities we do cover">
          <RelatedPills
            related={result.related}
            onOpen={onOpen}
            source="search_related"
          />
        </InfoBlock>
      )}

      <button
        onClick={() => onOpen(undefined, "nav")}
        className="mt-3 rounded text-sm font-medium text-brand transition-colors hover:text-brand-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        Browse all capabilities →
      </button>
    </div>
  );
}

function CapabilityAnswer({
  result,
  onOpen,
}: {
  result: SearchResult;
  onOpen: OpenExplorer;
}) {
  return (
    <div className={CARD}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <MatchBadge confidence={result.match_confidence} />
        {result.matched_capability && (
          <button
            onClick={() =>
              onOpen(result.matched_id ?? undefined, "search_match")
            }
            className="rounded text-sm font-semibold text-brand underline-offset-2 transition-colors hover:text-brand-ink hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            {result.matched_capability}
          </button>
        )}
        {result.readiness && <ReadinessBadge readiness={result.readiness} />}
      </div>

      {/* 1. The short answer. A direct match says yes outright; an adjacent one
          never says yes or no — it goes straight to how the reader would get at
          what they asked. Either way the description of the output comes from
          the catalogue, so it reads the same here as it does when browsed to. */}
      {result.output_form && (
        <InfoBlock label="The short answer">
          <p className="text-sm font-medium leading-relaxed text-brand-ink">
            {result.match_confidence === "adjacent"
              ? "You can get at this by reading:"
              : "Yes — you can get this data."}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-stone-700">
            {result.output_form}
          </p>
        </InfoBlock>
      )}

      {/* 2. Why it matters — the model's paragraph, unchanged. */}
      {result.why_it_matters && (
        <InfoBlock
          label={
            result.match_confidence === "adjacent"
              ? "Why this data matters"
              : "Why this matters"
          }
        >
          <p className="text-sm leading-relaxed text-stone-700">
            {result.why_it_matters}
          </p>
        </InfoBlock>
      )}

      {/* 3. What it would take. */}
      {result.data_needed.length > 0 && (
        <InfoBlock label="What data you need to collect">
          <ul className="flex flex-col gap-2">
            {result.data_needed.map((item, i) => (
              <li
                key={i}
                className="flex gap-2.5 text-sm leading-relaxed text-stone-700"
              >
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand/50" />
                {item}
              </li>
            ))}
          </ul>
        </InfoBlock>
      )}

      {/* 4. Examples, open. */}
      {result.examples?.length > 0 && (
        <InfoBlock label="Examples">
          <WorkedExamples examples={result.examples} />
        </InfoBlock>
      )}

      {result.related.length > 0 && (
        <InfoBlock label="Related capabilities">
          <RelatedPills
            related={result.related}
            onOpen={onOpen}
            source="search_related"
          />
        </InfoBlock>
      )}
    </div>
  );
}

/**
 * The most persuasive copy in the catalogue — and the longest, at roughly 800
 * characters for the pair. Shown open, so the proof is read rather than clicked.
 *
 * These scenarios carry invented figures to make them concrete. CLAUDE.md §5
 * forbids a fabricated number reaching a prospect unmarked, so the caveat sits
 * directly above them and is read in the same breath. That placement is the part
 * that matters; the disclosure that used to wrap them only ever controlled
 * length. An unlabelled figure in front of an airport executive is the single
 * worst failure mode this tool has — it invites them to believe you measured
 * their estate.
 */
function WorkedExamples({ examples }: { examples: string[] }) {
  return (
    <div>
      <p className="text-xs italic text-stone-400">
        Illustrative scenarios. The figures are made up to show the shape of the
        insight — they are not measurements from your airport.
      </p>
      <ol className="mt-3 flex list-none flex-col gap-3">
        {examples.map((ex, i) => (
          <li
            key={i}
            className="border-l-2 border-brand/25 pl-3 text-sm leading-relaxed text-stone-700"
          >
            {ex}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** A "how it works" article — the answer to a method question. */
function ExplainerAnswer({
  result,
  onOpen,
}: {
  result: SearchResult;
  onOpen: OpenExplorer;
}) {
  const article = result.explainer!;
  return (
    <div className={CARD}>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-sm font-medium text-brand">
          How it works
        </span>
      </div>

      <h2 className="text-base font-semibold tracking-tight text-brand-ink">
        {article.title}
      </h2>

      {/* The article body is authored and identical for every question that
          reaches it, which is what keeps a method answer consistent between
          demos. This paragraph is the only part written for the question that
          was actually asked — without it, "can I see a named airport?" and
          "will you share my till data?" returned the same words. */}
      {result.why_it_matters && (
        <InfoBlock label="The short answer">
          <p className="text-sm font-medium leading-relaxed text-brand-ink">
            {result.why_it_matters}
          </p>
        </InfoBlock>
      )}

      <div className="mt-4 flex flex-col gap-3">
        {article.body.split("\n\n").map((para, i) => (
          <p key={i} className="text-sm leading-relaxed text-stone-700">
            {para}
          </p>
        ))}
      </div>

      {result.related.length > 0 && (
        <InfoBlock label="Capabilities this underpins">
          <RelatedPills
            related={result.related}
            onOpen={onOpen}
            source="explainer_related"
          />
        </InfoBlock>
      )}
    </div>
  );
}

/** Several capabilities in sequence, for a goal one capability can't answer. */
function PlaybookAnswer({
  result,
  onOpen,
}: {
  result: SearchResult;
  onOpen: OpenExplorer;
}) {
  const play = result.playbook!;
  return (
    <div className={CARD}>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-sm font-medium text-brand">
          {play.steps.length} capabilities, in order
        </span>
      </div>

      <h2 className="text-base font-semibold tracking-tight text-brand-ink">
        {play.title}
      </h2>

      {result.why_it_matters && (
        <p className="mt-2 text-sm leading-relaxed text-stone-700">
          {result.why_it_matters}
        </p>
      )}

      <ol className="mt-4 flex flex-col gap-4">
        {play.steps.map((step, i) => (
          <li key={step.id} className="flex gap-3">
            <span
              aria-hidden
              className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand/10 text-xs font-semibold text-brand"
            >
              {i + 1}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => onOpen(step.id, "playbook_step")}
                  className="rounded text-sm font-semibold text-brand underline-offset-2 transition-colors hover:text-brand-ink hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  {step.name}
                </button>
                <ReadinessBadge readiness={step.readiness} />
              </div>
              <p className="mt-1 text-sm leading-relaxed text-stone-700">
                {step.why}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** "We hold this data — what does it unlock?" */
function InventoryAnswer({
  result,
  onOpen,
}: {
  result: SearchResult;
  onOpen: OpenExplorer;
}) {
  const inv = result.inventory!;
  const holdings = inv.sourceLabels.length
    ? inv.sourceLabels.join(" and ")
    : "no data feeds of your own";

  return (
    <div className={CARD}>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-sm font-medium text-brand">
          Your data position
        </span>
      </div>

      <p className="text-sm leading-relaxed text-stone-700">
        With {holdings},{" "}
        <strong className="font-semibold text-brand-ink">
          {inv.unlocked} of {inv.total}
        </strong>{" "}
        capabilities are reachable once the beacon network is in — and{" "}
        <strong className="font-semibold text-brand-ink">
          {inv.beforeBeacons}
        </strong>{" "}
        of those need no install at all.
      </p>

      {result.why_it_matters && (
        <p className="mt-3 text-sm leading-relaxed text-stone-700">
          {result.why_it_matters}
        </p>
      )}

      {inv.highlights.length > 0 && (
        <InfoBlock label="Where that gets you">
          <ul className="flex flex-col gap-3">
            {inv.highlights.map((h) => (
              <li key={h.id}>
                <button
                  onClick={() => onOpen(h.id, "inventory_highlight")}
                  className="rounded text-sm font-semibold text-brand underline-offset-2 transition-colors hover:text-brand-ink hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  {h.name}
                </button>
                <p className="mt-0.5 text-sm leading-relaxed text-stone-700">
                  {h.why}
                </p>
              </li>
            ))}
          </ul>
        </InfoBlock>
      )}

      {inv.nextUnlock && (
        <InfoBlock label="The biggest single addition">
          <p className="text-sm leading-relaxed text-stone-700">
            Adding {inv.nextUnlock.label} would open up a further{" "}
            {inv.nextUnlock.additional} capabilities.
          </p>
        </InfoBlock>
      )}
    </div>
  );
}

function RelatedPills({
  related,
  onOpen,
  source,
}: {
  related: RelatedCapability[];
  onOpen: OpenExplorer;
  // Which block these pills sit under — the same component renders the AI
  // answer's "related capabilities" and an article's "capabilities this
  // underpins", and the two are worth telling apart in the log.
  source: EventSource;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {related.map((r) => (
        <button
          key={r.id}
          onClick={() => onOpen(r.id, source)}
          className="inline-flex items-center rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-medium text-stone-600 transition-colors hover:border-brand hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          {r.name}
        </button>
      ))}
    </div>
  );
}

function InfoBlock({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-4 first:mt-0">
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-400">
        {label}
      </h2>
      {children}
    </div>
  );
}
