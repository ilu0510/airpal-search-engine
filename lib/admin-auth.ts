/**
 * Bearer-key check for the internal admin reads.
 *
 * Extracted so `/api/questions` and `/api/events` cannot drift apart: both sit
 * on a public, unauthenticated site, and a comparison that is timing-safe in one
 * route and naive in the other is worse than having only one route.
 *
 * Server-only. Nothing under `app/` may import this from a client component.
 */
import { NextRequest } from "next/server";
import { createHash, timingSafeEqual } from "crypto";

/** Admin reads must never be indexed, whatever else happens. */
export const NOINDEX = { "X-Robots-Tag": "noindex, nofollow" } as const;

/** Hash both sides so the compare is fixed-length and leaks no key length. */
function sha256(s: string): Buffer {
  return createHash("sha256").update(s, "utf8").digest();
}

/**
 * Accepts `Authorization: Bearer <key>` or `?key=<key>` — the second so a CSV
 * download can be a plain URL that a browser or curl can fetch.
 */
export function isAuthorised(req: NextRequest, expected: string): boolean {
  const header = req.headers.get("authorization") ?? "";
  const supplied = header.toLowerCase().startsWith("bearer ")
    ? header.slice(7).trim()
    : (req.nextUrl.searchParams.get("key") ?? "");
  if (!supplied) return false;
  return timingSafeEqual(sha256(supplied), sha256(expected));
}
