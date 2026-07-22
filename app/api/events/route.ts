/**
 * The interaction log — write (public) and read (admin).
 *
 *   POST /api/events                        → 204. Called by the browser.
 *   GET  /api/events?limit=2000             → JSON (Authorization: Bearer <key>)
 *   GET  /api/events?format=csv&key=<key>   → CSV
 *
 * POST is necessarily public: the browser calls it. It is therefore rate limited
 * and writes nothing it has not resolved against data/matrix.json first — see
 * `resolveEvent` in lib/events.ts. GET fails CLOSED on the same
 * `QUESTIONS_ADMIN_KEY` as the question log; there is no unauthenticated read.
 */
import { NextRequest, NextResponse, after } from "next/server";
import { Ratelimit } from "@upstash/ratelimit";

import { redis, REDIS_CONFIGURED } from "@/lib/redis";
import { isAuthorised, NOINDEX } from "@/lib/admin-auth";
import {
  logEvents,
  readEvents,
  resolveEvent,
  MAX_EVENTS_PER_BATCH,
  type InteractionEvent,
} from "@/lib/events";

export const runtime = "nodejs";
export const dynamic = "force-dynamic"; // never cache an admin read

const DEFAULT_LIMIT = 2000;
const MAX_LIMIT = 20000;

/** Safety backstop on the raw body, independent of the per-batch event cap. */
const MAX_BODY_CHARS = 32000;

// ---------------------------------------------------------------------------
// Rate limiting (optional): 60 batches / minute / IP.
//
// Looser than /api/search's 10/min because a batch is cheap and legitimate
// browsing flushes every few seconds — but still bounded, because the endpoint
// is public and every write costs Upstash commands shared with the rate limiter
// and the question log. Fails OPEN, like the search route: a tracking failure
// must never take the pitch tool down.
// ---------------------------------------------------------------------------
let ratelimit: Ratelimit | null = null;
if (redis) {
  ratelimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(60, "60 s"),
    prefix: "airpal-events",
    analytics: false,
  });
}

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "127.0.0.1";
}

/** Same sanitiser the search route applies to `conversationId`. */
function readSession(body: unknown): string | null {
  const raw = (body as { session?: unknown })?.session;
  if (typeof raw !== "string") return null;
  const clean = raw.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
  return clean.length > 0 ? clean : null;
}

export async function POST(req: NextRequest) {
  try {
    // Nothing to write to, and nothing the caller can do about it. 204 rather
    // than an error: the browser neither reads nor reports this response.
    if (!REDIS_CONFIGURED) return new NextResponse(null, { status: 204 });

    if (ratelimit) {
      try {
        const { success } = await ratelimit.limit(getClientIp(req));
        if (!success) return new NextResponse(null, { status: 429 });
      } catch {
        // Fail open — see the note above. Deliberately not logged: unlike
        // /api/search there is no paid call behind this, so an outage here is
        // not urgent and would only add noise to the Vercel logs.
      }
    }

    const rawBody = await req.text();
    if (rawBody.length > MAX_BODY_CHARS) {
      return new NextResponse(null, { status: 413 });
    }

    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return new NextResponse(null, { status: 400 });
    }

    const session = readSession(body);
    const raw = (body as { events?: unknown })?.events;
    if (!session || !Array.isArray(raw)) {
      return new NextResponse(null, { status: 400 });
    }

    // Resolve before writing: anything whose target is not in the catalogue is
    // dropped, so the log can only ever contain real capabilities, themes and
    // explainers.
    const events = raw
      .slice(0, MAX_EVENTS_PER_BATCH)
      .map((e) => resolveEvent(e, session))
      .filter((e): e is InteractionEvent => e !== null);

    if (events.length > 0) {
      // After the response is flushed, so a beacon sent as the tab closes is
      // acknowledged immediately. logEvents swallows its own errors.
      after(logEvents(events));
    }

    return new NextResponse(null, { status: 204 });
  } catch (err) {
    console.error(
      "[api/events] Unhandled error on write:",
      err instanceof Error ? err.message : "unknown error"
    );
    // The visitor never sees this and cannot act on it.
    return new NextResponse(null, { status: 204 });
  }
}

// ---------------------------------------------------------------------------
// Read
// ---------------------------------------------------------------------------
function readLimit(req: NextRequest): number {
  const raw = Number(req.nextUrl.searchParams.get("limit"));
  if (!Number.isFinite(raw) || raw <= 0) return DEFAULT_LIMIT;
  return Math.min(Math.floor(raw), MAX_LIMIT);
}

const CSV_COLUMNS = [
  "ts",
  "session",
  "name",
  "target",
  "label",
  "theme",
  "source",
] as const;

function csvCell(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  return `"${s.replace(/"/g, '""')}"`;
}

function toCsv(entries: InteractionEvent[]): string {
  const rows = entries.map((e) =>
    CSV_COLUMNS.map((c) => csvCell(e[c])).join(",")
  );
  // BOM so Excel opens UTF-8 capability names (with their "×") correctly.
  return `﻿${CSV_COLUMNS.join(",")}\n${rows.join("\n")}\n`;
}

export async function GET(req: NextRequest) {
  const expected = process.env.QUESTIONS_ADMIN_KEY;
  if (!expected) {
    console.error("[api/events] QUESTIONS_ADMIN_KEY is not configured.");
    return NextResponse.json(
      {
        error:
          "The interaction log is not configured (QUESTIONS_ADMIN_KEY is unset).",
      },
      { status: 503, headers: NOINDEX }
    );
  }

  if (!isAuthorised(req, expected)) {
    return NextResponse.json(
      { error: "Unauthorised." },
      { status: 401, headers: NOINDEX }
    );
  }

  if (!REDIS_CONFIGURED) {
    return NextResponse.json(
      {
        error:
          "No interaction store is configured. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.",
      },
      { status: 503, headers: NOINDEX }
    );
  }

  try {
    const { total, entries } = await readEvents(readLimit(req));

    if (req.nextUrl.searchParams.get("format") === "csv") {
      return new NextResponse(toCsv(entries), {
        status: 200,
        headers: {
          ...NOINDEX,
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="airpal-interactions.csv"',
        },
      });
    }

    return NextResponse.json(
      { total, returned: entries.length, entries },
      { status: 200, headers: NOINDEX }
    );
  } catch (err) {
    console.error(
      "[api/events] Read failed:",
      err instanceof Error ? err.message : "unknown error"
    );
    return NextResponse.json(
      { error: "Could not read the interaction log." },
      { status: 500, headers: NOINDEX }
    );
  }
}
