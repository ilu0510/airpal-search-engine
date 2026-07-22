"use client";

/**
 * Browse-interaction tracking — the browser half.
 *
 * Why this exists: the question log records what people *ask*, but the
 * free-explore catalogue is the other half of the product (CLAUDE.md §3) and was
 * entirely unmeasured — it is a client component reading data/matrix.json
 * directly, so browsing produced no network request at all and left no trace
 * anywhere. This records which value areas and capabilities actually draw
 * attention, and which surface the click came from, so the "2–3 quietly-listed
 * related capabilities" bet in §3a can be checked against evidence.
 *
 * Privacy: the only identifier is `session` — a random id minted per page load
 * and held in a module-level variable. It is never written to a cookie,
 * localStorage or sessionStorage, so nothing is stored on the visitor's device
 * and a refresh mints a new one. It groups the clicks of one sitting and means
 * nothing outside the log. This is the same shape as the chat's `conversation`
 * id, and the same promise made in `lib/question-log.ts` and
 * `docs/deploying.md` § The question log: no IP, no visitor identifier.
 *
 * Everything here fails silently. Tracking must never cost the visitor an
 * interaction, a frame, or an error message.
 */

/** What happened. Deliberately few — selections and navigation, not every click. */
export type EventName =
  | "explorer_open"
  | "theme_open"
  | "capability_view"
  | "explainer_view";

/**
 * Which surface the click came from. This is the point of the exercise: a
 * capability view arrived at by browsing means something different from one
 * reached by tapping a related pill under an AI answer.
 */
export type EventSource =
  | "nav" // the header "Explore all capabilities" button
  | "browse" // clicked inside the explorer itself
  | "search_match" // the primary matched capability in an answer
  | "search_related" // a "related capabilities" pill
  | "playbook_step" // a step in a playbook answer
  | "inventory_highlight" // a highlight in a data-inventory answer
  | "explainer_related"; // "capabilities this underpins", inside an article

interface QueuedEvent {
  ts: string;
  name: EventName;
  target: string | null;
  source: EventSource;
}

const ENDPOINT = "/api/events";

/**
 * Batching, not per-click POSTs. The Upstash free tier's command budget is
 * shared with the rate limiter and the question log, and exhausting it would
 * break both — so a whole browse session costs a handful of writes rather than
 * one per click. Each flush is a single pipelined lpush + ltrim regardless of
 * how many events it carries.
 */
const FLUSH_DELAY_MS = 4000;
const MAX_QUEUE = 25;

let session: string | null = null;
let queue: QueuedEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let listening = false;

function randomId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

/**
 * The id for this page load. Minted lazily — never during render, which would
 * differ between server and client and break hydration. Call it from event
 * handlers and effects only.
 *
 * Shared with the chat so a visit's browsing and its questions carry the same
 * id and can be read as one journey.
 */
export function sessionId(): string {
  if (!session) session = randomId();
  return session;
}

function flush(onExit = false): void {
  if (queue.length === 0) return;

  const batch = queue;
  queue = [];
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }

  const body = JSON.stringify({ session: sessionId(), events: batch });

  try {
    // On the way out, sendBeacon is the only thing guaranteed to survive the
    // page being torn down — a plain fetch is cancelled with the document.
    if (
      onExit &&
      typeof navigator !== "undefined" &&
      typeof navigator.sendBeacon === "function"
    ) {
      navigator.sendBeacon(
        ENDPOINT,
        new Blob([body], { type: "application/json" })
      );
      return;
    }

    void fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {
      // Swallowed: a dropped batch is not worth a console error on a page shown
      // to airport executives.
    });
  } catch {
    // Same.
  }
}

/** Record one interaction. Safe to call from anywhere, including during SSR. */
export function track(
  name: EventName,
  opts: { target?: string | null; source: EventSource }
): void {
  if (typeof window === "undefined") return;

  queue.push({
    ts: new Date().toISOString(),
    name,
    target: opts.target ?? null,
    source: opts.source,
  });

  // Registered on first use rather than at module load, so a visitor who never
  // interacts never has listeners attached.
  if (!listening) {
    listening = true;
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flush(true);
    });
    // pagehide fires on bfcache navigations where visibilitychange may not.
    window.addEventListener("pagehide", () => flush(true));
  }

  if (queue.length >= MAX_QUEUE) {
    flush();
    return;
  }
  if (!timer) timer = setTimeout(() => flush(), FLUSH_DELAY_MS);
}
