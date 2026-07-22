/**
 * The interaction log — what visitors select in the free-explore catalogue.
 *
 * The companion to `lib/question-log.ts`. That one records what people *ask*;
 * this one records what they *open* — which value areas they self-identify with,
 * which of the 83 capabilities they read, and which surface sent them there.
 * Together, and joined on `session`, they show a whole visit: explored Security's
 * Commercial Impact, read two capabilities in it, then asked what queues cost.
 *
 * Storage is the same Upstash instance as rate limiting and the question log, so
 * this adds no infrastructure and no new environment variable — reads are gated
 * by the existing `QUESTIONS_ADMIN_KEY`.
 *
 * Privacy: exactly the promise the question log makes. No IP, no visitor
 * identifier. `session` is a random per-page-load id from the browser that is
 * never persisted on the device (see `lib/track.ts`).
 *
 * **The client only ever names an id; this module supplies the label.** That is
 * the same rule the search route applies to the model, and for the same reason:
 * the endpoint is public, so an event whose target does not resolve against
 * data/matrix.json is dropped rather than written. Nothing a crafted request
 * types can reach the admin table.
 *
 * Server-only. Nothing under `app/` may import this from a client component.
 */
import { redis } from "./redis";
import {
  CELL_BY_ID,
  EXPLAINER_BY_ID,
  THEME_BY_ID,
  capabilityName,
} from "./capabilities";
import type { EventName, EventSource } from "./track";

// Re-exported so server code can name these without importing a "use client"
// module for its types alone.
export type { EventName, EventSource };

const EVENT_NAMES: EventName[] = [
  "explorer_open",
  "theme_open",
  "capability_view",
  "explainer_view",
];

const EVENT_SOURCES: EventSource[] = [
  "nav",
  "browse",
  "search_match",
  "search_related",
  "playbook_step",
  "inventory_highlight",
  "explainer_related",
];

/** Newest-first list of interactions. */
const KEY = "airpal:events";

/**
 * Hard cap on retained entries. Interactions run far hotter than questions — a
 * single browse session produces five to fifteen — so this is deliberately
 * larger than the question log's 5,000. At ~200 bytes each it is roughly 4 MB,
 * comfortable on Upstash's free tier. Oldest entries fall off the end.
 */
const MAX_ENTRIES = 20000;

/** Bound one batch, so a crafted request cannot push arbitrary volume. */
export const MAX_EVENTS_PER_BATCH = 50;

/** How far a client-supplied timestamp may sit from the server's clock. */
const MAX_CLOCK_SKEW_MS = 24 * 60 * 60 * 1000;

export interface InteractionEvent {
  /** ISO-8601, UTC. */
  ts: string;
  /** Random per-page-load id. Groups one visit; identifies no one. */
  session: string;
  name: EventName;
  /** The capability, theme or explainer id this refers to. Null for explorer_open. */
  target: string | null;
  /** Human-readable name, resolved here from the catalogue — never from the client. */
  label: string | null;
  /** Outcome theme id this touches, so views roll up by value area. */
  theme: string | null;
  source: EventSource;
}

/**
 * Validate one raw client event and resolve its label against the catalogue.
 * Returns null for anything that does not resolve — the event is then dropped.
 */
export function resolveEvent(
  raw: unknown,
  session: string
): InteractionEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const e = raw as {
    ts?: unknown;
    name?: unknown;
    target?: unknown;
    source?: unknown;
  };

  if (typeof e.name !== "string") return null;
  if (!(EVENT_NAMES as string[]).includes(e.name)) return null;
  const name = e.name as EventName;

  if (typeof e.source !== "string") return null;
  if (!(EVENT_SOURCES as string[]).includes(e.source)) return null;
  const source = e.source as EventSource;

  const target = typeof e.target === "string" && e.target ? e.target : null;

  // Trust the client's clock only within a day of ours; a batch flushed on exit
  // can legitimately carry events from minutes earlier, so the server's own
  // stamp would collapse a whole session onto one instant.
  const now = Date.now();
  let ts = new Date(now).toISOString();
  if (typeof e.ts === "string") {
    const parsed = Date.parse(e.ts);
    if (Number.isFinite(parsed) && Math.abs(now - parsed) <= MAX_CLOCK_SKEW_MS) {
      ts = new Date(parsed).toISOString();
    }
  }

  let label: string | null = null;
  let theme: string | null = null;

  switch (name) {
    case "explorer_open":
      // Carries no target — it records that the catalogue was opened at all.
      break;

    case "theme_open": {
      const t = target ? THEME_BY_ID.get(target) : undefined;
      if (!t) return null;
      label = t.name;
      theme = t.id;
      break;
    }

    case "capability_view": {
      const cell = target ? CELL_BY_ID.get(target) : undefined;
      if (!cell) return null;
      label = capabilityName(cell);
      theme = cell.theme;
      break;
    }

    case "explainer_view": {
      const article = target ? EXPLAINER_BY_ID.get(target) : undefined;
      if (!article) return null;
      label = article.title;
      break;
    }
  }

  return { ts, session, name, target, label, theme, source };
}

/**
 * Append a batch to the log.
 *
 * Never throws and never rejects — a logging failure must not surface to the
 * visitor. One lpush carries the whole batch, so the Redis command cost is two
 * per flush regardless of how many events it holds.
 */
export async function logEvents(events: InteractionEvent[]): Promise<void> {
  if (!redis) return; // no Upstash configured (local dev) — silently skip
  if (events.length === 0) return;

  try {
    // The client queues oldest-first, and LPUSH prepends its arguments in turn,
    // so passing them in that order leaves the list strictly newest-first —
    // batch boundaries included. Same ordering as the question log, so the two
    // read the same way. (Reading one visit in forward order is the viewer's
    // job; it reverses when the feed is pinned to a single session.)
    const payload = events.map((e) => JSON.stringify(e));
    await redis
      .pipeline()
      .lpush(KEY, ...payload)
      .ltrim(KEY, 0, MAX_ENTRIES - 1)
      .exec();
  } catch (err) {
    console.error(
      "[event-log] write failed:",
      err instanceof Error ? err.message : "unknown error"
    );
  }
}

/**
 * The Upstash client JSON-parses responses automatically, so an entry may come
 * back as an object even though we pushed a string. Accept either, and drop
 * anything unreadable rather than failing the whole read.
 */
function coerce(raw: unknown): InteractionEvent | null {
  let value = raw;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (!value || typeof value !== "object") return null;
  const e = value as Partial<InteractionEvent>;
  if (typeof e.ts !== "string" || typeof e.name !== "string") return null;
  if (!(EVENT_NAMES as string[]).includes(e.name)) return null;

  return {
    ts: e.ts,
    session: typeof e.session === "string" ? e.session : "",
    name: e.name as EventName,
    target: typeof e.target === "string" ? e.target : null,
    label: typeof e.label === "string" ? e.label : null,
    theme: typeof e.theme === "string" ? e.theme : null,
    source: (EVENT_SOURCES as string[]).includes(e.source as string)
      ? (e.source as EventSource)
      : "browse",
  };
}

export interface EventLogPage {
  /** Total entries retained, which may exceed the number returned. */
  total: number;
  entries: InteractionEvent[];
}

/** Read the most recent `limit` interactions, newest first. */
export async function readEvents(limit: number): Promise<EventLogPage> {
  if (!redis) return { total: 0, entries: [] };

  const [total, raw] = await Promise.all([
    redis.llen(KEY),
    redis.lrange<unknown>(KEY, 0, Math.max(0, limit - 1)),
  ]);

  return {
    total,
    entries: raw.map(coerce).filter((e): e is InteractionEvent => e !== null),
  };
}
