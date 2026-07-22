/**
 * The question log — every question asked of the AI search, and what it
 * answered.
 *
 * Why this exists: this is a pre-sales tool, so what a prospect *asks* is the
 * product signal. A question the tool could not answer (`can_answer: false`) is
 * the most valuable entry in here — it is either a gap in `data/matrix.json` or
 * a capability AirPal should consider building. Reading the log tells you what
 * airports actually want to know, in their own words.
 *
 * Storage is the Upstash Redis instance that already backs rate limiting, so
 * this adds no new infrastructure — only one new env var, for reading the log
 * back out (`QUESTIONS_ADMIN_KEY`, consumed by `app/api/questions/route.ts`).
 *
 * Privacy: we deliberately store NO IP address and NO other visitor identifier.
 * The product is pitched on a privacy story (there is an explainer article about
 * exactly that), and logging the identity of a prospect browsing a public URL
 * would contradict it. `conversation` is a random id the browser mints per
 * thread — it groups follow-ups together and means nothing outside this log.
 * `session` is the same idea one level up: a random id minted per page load,
 * never stored on the visitor's device, shared with `lib/events.ts` so a visit's
 * browsing and its questions can be read as one journey.
 *
 * This module is server-only. Nothing under `app/` may import it from a client
 * component; the API routes are its only consumers.
 */
import { redis } from "./redis";

/** Which catalogue answered — mirrors the search route's response `kind`. */
export type AnswerKind =
  | "capability"
  | "explainer"
  | "playbook"
  | "inventory"
  | "none";

/**
 * Whether the matched capability measures what was actually asked.
 *
 * The agent is deliberately generous: a question the catalogue only half-covers
 * still resolves to the nearest real capability rather than a refusal. That is
 * right for a pre-sales tool, but it would otherwise erase the signal this log
 * exists for — `can_answer: false` used to be the list of gaps in the data, and
 * a generous agent drives it towards zero. "adjacent" is where that signal moved.
 */
export type MatchConfidence = "direct" | "adjacent";

/** Newest-first list of logged questions. */
const KEY = "airpal:questions";

/**
 * Hard cap on retained entries. At ~400 bytes each this is well under 2 MB —
 * comfortable on Upstash's free tier — and far more history than a pre-sales
 * tool needs. Oldest entries fall off the end.
 */
const MAX_ENTRIES = 5000;

/**
 * Questions are already capped at 500 words / 8,000 characters by the route.
 * Store less again: intent is legible in the first 1,000 characters, and this
 * bounds worst-case memory to a few megabytes rather than forty.
 */
const MAX_QUESTION_CHARS = 1000;

export interface QuestionLogEntry {
  /** ISO-8601, UTC. */
  ts: string;
  /** Random per-thread id from the browser, or null for a legacy single-turn call. */
  conversation: string | null;
  /**
   * Random per-page-load id, shared with the interaction log in `lib/events.ts`.
   * Joins what a visit browsed to what it then asked. Null on calls that predate
   * the field, and on the legacy single-turn shape.
   */
  session: string | null;
  /** 1-based position of this question within its conversation. */
  turn: number;
  /** The question as typed, truncated to MAX_QUESTION_CHARS. */
  question: string;
  kind: AnswerKind;
  can_answer: boolean;
  /**
   * "adjacent" means the catalogue was stretched to answer this — the
   * capability addresses the question underneath, not the question as asked.
   * Read these the way you used to read the unanswered ones: each is a question
   * the data only half-covers, and so a candidate for the roadmap.
   */
  match_confidence: MatchConfidence;
  matched_id: string | null;
  /** Human-readable match — capability name, or explainer/playbook title. */
  matched: string | null;
  /** Round-trip time for the model call, in milliseconds. */
  ms: number;
}

function truncate(s: string, max: number): string {
  return s.length <= max ? s : `${s.slice(0, max)}…`;
}

/**
 * Append one question to the log.
 *
 * Never throws and never rejects: a logging failure must not cost the user their
 * answer. Callers invoke this through `after()` so it also costs them no
 * latency — the response is already on the wire by the time this runs.
 */
export async function logQuestion(entry: QuestionLogEntry): Promise<void> {
  if (!redis) return; // no Upstash configured (local dev) — silently skip

  try {
    await redis
      .pipeline()
      .lpush(KEY, JSON.stringify({ ...entry, question: truncate(entry.question, MAX_QUESTION_CHARS) }))
      .ltrim(KEY, 0, MAX_ENTRIES - 1)
      .exec();
  } catch (err) {
    // Log and move on. The answer has already been delivered.
    console.error(
      "[question-log] write failed:",
      err instanceof Error ? err.message : "unknown error"
    );
  }
}

/**
 * The Upstash client JSON-parses responses automatically, so an entry may come
 * back as an object even though we pushed a string. Accept either, and drop
 * anything unreadable rather than failing the whole read.
 */
function coerce(raw: unknown): QuestionLogEntry | null {
  let value = raw;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (!value || typeof value !== "object") return null;
  const e = value as Partial<QuestionLogEntry>;
  if (typeof e.ts !== "string" || typeof e.question !== "string") return null;
  return {
    ts: e.ts,
    conversation: typeof e.conversation === "string" ? e.conversation : null,
    session: typeof e.session === "string" ? e.session : null,
    turn: typeof e.turn === "number" ? e.turn : 1,
    question: e.question,
    kind: (e.kind ?? "none") as AnswerKind,
    can_answer: e.can_answer === true,
    // Entries written before the field existed read as "direct" — they predate
    // the generous-matching change, so nothing was stretched to produce them.
    match_confidence: e.match_confidence === "adjacent" ? "adjacent" : "direct",
    matched_id: typeof e.matched_id === "string" ? e.matched_id : null,
    matched: typeof e.matched === "string" ? e.matched : null,
    ms: typeof e.ms === "number" ? e.ms : 0,
  };
}

export interface QuestionLogPage {
  /** Total entries retained, which may exceed the number returned. */
  total: number;
  entries: QuestionLogEntry[];
}

/** Read the most recent `limit` questions, newest first. */
export async function readQuestions(limit: number): Promise<QuestionLogPage> {
  if (!redis) return { total: 0, entries: [] };

  const [total, raw] = await Promise.all([
    redis.llen(KEY),
    redis.lrange<unknown>(KEY, 0, Math.max(0, limit - 1)),
  ]);

  return {
    total,
    entries: raw
      .map(coerce)
      .filter((e): e is QuestionLogEntry => e !== null),
  };
}
