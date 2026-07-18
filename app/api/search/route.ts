import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

import matrix from "@/data/matrix.json";

// The model is confirmed by the operator; change here only.
const MODEL = "claude-sonnet-5";

const MAX_QUERY_LENGTH = 500;

export const runtime = "nodejs";

// ---------------------------------------------------------------------------
// Rate limiting (optional): 10 requests / minute / IP.
// If Upstash env vars are absent we log a warning and skip limiting so that
// local development still runs without a Redis instance.
// ---------------------------------------------------------------------------
const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;

let ratelimit: Ratelimit | null = null;
if (upstashUrl && upstashToken) {
  ratelimit = new Ratelimit({
    redis: new Redis({ url: upstashUrl, token: upstashToken }),
    limiter: Ratelimit.slidingWindow(10, "60 s"),
    prefix: "airpal-data-explorer",
    analytics: false,
  });
} else {
  console.warn(
    "[api/search] UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN not set — rate limiting is DISABLED. Do not run like this in production."
  );
}

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    // x-forwarded-for may be a comma-separated list; the first entry is the client.
    return forwarded.split(",")[0].trim();
  }
  return req.headers.get("x-real-ip") ?? "127.0.0.1";
}

// ---------------------------------------------------------------------------
// System prompt
// ---------------------------------------------------------------------------
const CAPABILITIES_JSON = JSON.stringify((matrix as { cells: unknown[] }).cells);

const SYSTEM_PROMPT = `You are the answer engine behind "AirPal Data Explorer", a search tool over a FIXED catalogue of analytical capabilities for an airport-data platform called AirPal.

Each capability is one cell of a matrix: a movement metric (row) crossed with a data source (column). Here is the complete, authoritative list of capabilities as JSON. This is your ONLY source of truth — do not invent, extrapolate, or assume any capability that is not in this list:

${CAPABILITIES_JSON}

Your job: match the user's question to the single closest capability, judging by its row, column, and what_it_is.

Respond with ONLY a valid JSON object (no markdown code fences, no prose before or after) with EXACTLY this shape:
{
  "can_answer": boolean,
  "matched_capability": string | null,
  "output_form": string,
  "data_needed": string[],
  "why_it_matters": string
}

Rules:
- If a capability matches the question:
  * can_answer = true
  * matched_capability = the capability named as "<row> × <column>" (e.g. "Zone Footfall × POS")
  * output_form = derive from that capability's what_it_is. State whether it is statistics, a chart, or a description. If it is a chart, say EXACTLY what is plotted — the x-axis, the y-axis, and any series/breakdown.
  * data_needed = that capability's "dependencies", each rewritten in plain language a non-technical airport executive would understand.
  * why_it_matters = the commercial decision this enables, grounded in that capability's "decision_enabled", written for an airport Head of Commercial.
- If NOTHING in the list matches:
  * can_answer = false
  * matched_capability = null
  * output_form = "" (empty string)
  * data_needed = []
  * why_it_matters = briefly explain that the question is outside AirPal's current data model, and name the 1-2 closest capabilities that ARE covered (by their "<row> × <column>" names). Never invent a capability.
- Be concrete and commercial in tone, as if briefing an airport Head of Commercial. No hedging, no meta-commentary, no apologies. Use the "×" character between row and column in capability names.`;

// ---------------------------------------------------------------------------
// Response shape returned to the client
// ---------------------------------------------------------------------------
interface SearchResult {
  can_answer: boolean;
  matched_capability: string | null;
  output_form: string;
  data_needed: string[];
  why_it_matters: string;
}

// Strip stray markdown fences and pull out the first JSON object.
function parseModelJson(raw: string): SearchResult {
  let text = raw.trim();

  // Remove ```json ... ``` or ``` ... ``` fences if the model added them.
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch) {
    text = fenceMatch[1].trim();
  }

  // If there is still surrounding prose, isolate the outermost JSON object.
  if (!text.startsWith("{")) {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      text = text.slice(start, end + 1);
    }
  }

  const parsed = JSON.parse(text) as Partial<SearchResult>;

  return {
    can_answer: Boolean(parsed.can_answer),
    matched_capability:
      typeof parsed.matched_capability === "string"
        ? parsed.matched_capability
        : null,
    output_form: typeof parsed.output_form === "string" ? parsed.output_form : "",
    data_needed: Array.isArray(parsed.data_needed)
      ? parsed.data_needed.filter((d): d is string => typeof d === "string")
      : [],
    why_it_matters:
      typeof parsed.why_it_matters === "string" ? parsed.why_it_matters : "",
  };
}

export async function POST(req: NextRequest) {
  try {
    // --- Parse & validate input --------------------------------------------
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Request body must be valid JSON." },
        { status: 400 }
      );
    }

    const query = (body as { query?: unknown })?.query;
    if (typeof query !== "string" || query.trim().length === 0) {
      return NextResponse.json(
        { error: "A non-empty 'query' string is required." },
        { status: 400 }
      );
    }

    if (query.length > MAX_QUERY_LENGTH) {
      return NextResponse.json(
        { error: `Query must be ${MAX_QUERY_LENGTH} characters or fewer.` },
        { status: 400 }
      );
    }

    // --- Rate limit --------------------------------------------------------
    if (ratelimit) {
      const ip = getClientIp(req);
      const { success, limit, remaining, reset } = await ratelimit.limit(ip);
      if (!success) {
        return NextResponse.json(
          { error: "Rate limit exceeded. Please try again in a moment." },
          {
            status: 429,
            headers: {
              "X-RateLimit-Limit": String(limit),
              "X-RateLimit-Remaining": String(remaining),
              "X-RateLimit-Reset": String(reset),
            },
          }
        );
      }
    }

    // --- API key -----------------------------------------------------------
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      console.error("[api/search] ANTHROPIC_API_KEY is not configured.");
      return NextResponse.json(
        { error: "The search service is not configured." },
        { status: 500 }
      );
    }

    // --- Call the model ----------------------------------------------------
    const anthropic = new Anthropic({ apiKey });

    const message = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: query }],
    });

    const rawText = message.content
      .filter((block): block is Anthropic.TextBlock => block.type === "text")
      .map((block) => block.text)
      .join("")
      .trim();

    if (!rawText) {
      throw new Error("Model returned an empty response.");
    }

    const result = parseModelJson(rawText);

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    // Never log the API key; log only a safe message.
    console.error(
      "[api/search] Unhandled error:",
      err instanceof Error ? err.message : "unknown error"
    );
    return NextResponse.json(
      { error: "Something went wrong while answering your question." },
      { status: 500 }
    );
  }
}
