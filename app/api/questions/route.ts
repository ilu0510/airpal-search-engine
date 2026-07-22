/**
 * Read the question log.
 *
 * This sits on a public, unauthenticated site, so it fails CLOSED: without
 * `QUESTIONS_ADMIN_KEY` set in the environment the route returns 503 and never
 * any data. There is no default key and no unauthenticated mode.
 *
 *   GET /api/questions?limit=500            → JSON  (Authorization: Bearer <key>)
 *   GET /api/questions?format=csv&key=<key> → CSV
 */
import { NextRequest, NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "crypto";

import { readQuestions, type QuestionLogEntry } from "@/lib/question-log";
import { REDIS_CONFIGURED } from "@/lib/redis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic"; // never cache an admin read

const DEFAULT_LIMIT = 500;
const MAX_LIMIT = 5000;

/** Hash both sides so the compare is fixed-length and leaks no key length. */
function sha256(s: string): Buffer {
  return createHash("sha256").update(s, "utf8").digest();
}

function isAuthorised(req: NextRequest, expected: string): boolean {
  const header = req.headers.get("authorization") ?? "";
  const supplied = header.toLowerCase().startsWith("bearer ")
    ? header.slice(7).trim()
    : (req.nextUrl.searchParams.get("key") ?? "");
  if (!supplied) return false;
  return timingSafeEqual(sha256(supplied), sha256(expected));
}

function readLimit(req: NextRequest): number {
  const raw = Number(req.nextUrl.searchParams.get("limit"));
  if (!Number.isFinite(raw) || raw <= 0) return DEFAULT_LIMIT;
  return Math.min(Math.floor(raw), MAX_LIMIT);
}

const CSV_COLUMNS = [
  "ts",
  "conversation",
  "turn",
  "question",
  "kind",
  "can_answer",
  "matched_id",
  "matched",
  "ms",
] as const;

function csvCell(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  // Quote everything: questions routinely contain commas, quotes and newlines.
  return `"${s.replace(/"/g, '""')}"`;
}

function toCsv(entries: QuestionLogEntry[]): string {
  const rows = entries.map((e) =>
    CSV_COLUMNS.map((c) => csvCell(e[c])).join(",")
  );
  // BOM so Excel opens UTF-8 questions correctly.
  return `﻿${CSV_COLUMNS.join(",")}\n${rows.join("\n")}\n`;
}

const NOINDEX = { "X-Robots-Tag": "noindex, nofollow" } as const;

export async function GET(req: NextRequest) {
  const expected = process.env.QUESTIONS_ADMIN_KEY;
  if (!expected) {
    console.error("[api/questions] QUESTIONS_ADMIN_KEY is not configured.");
    return NextResponse.json(
      { error: "The question log is not configured (QUESTIONS_ADMIN_KEY is unset)." },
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
          "No question store is configured. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.",
      },
      { status: 503, headers: NOINDEX }
    );
  }

  try {
    const { total, entries } = await readQuestions(readLimit(req));

    if (req.nextUrl.searchParams.get("format") === "csv") {
      return new NextResponse(toCsv(entries), {
        status: 200,
        headers: {
          ...NOINDEX,
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="airpal-questions.csv"',
        },
      });
    }

    return NextResponse.json(
      { total, returned: entries.length, entries },
      { status: 200, headers: NOINDEX }
    );
  } catch (err) {
    console.error(
      "[api/questions] Read failed:",
      err instanceof Error ? err.message : "unknown error"
    );
    return NextResponse.json(
      { error: "Could not read the question log." },
      { status: 500, headers: NOINDEX }
    );
  }
}
