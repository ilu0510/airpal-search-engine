import { NextRequest, NextResponse, after } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { Ratelimit } from "@upstash/ratelimit";

import { redis } from "@/lib/redis";
import { logQuestion, type AnswerKind } from "@/lib/question-log";
import {
  CELLS,
  CELL_BY_ID,
  EXPLAINERS,
  EXPLAINER_BY_ID,
  PLAYBOOKS,
  PLAYBOOK_BY_ID,
  capabilityName,
  plainDependencies,
  readinessFor,
  relatedFor,
  normalizeSources,
  inventoryFor,
  type Readiness,
  type Inventory,
} from "@/lib/capabilities";

// The model is confirmed by the operator; change here only.
const MODEL = "claude-sonnet-5";

const MAX_WORDS = 500; // user-facing question limit
const MAX_CHARS = 8000; // safety backstop (abuse / tokens)
const MAX_MESSAGES = 30; // bound conversation length (tokens + abuse)
const MAX_RELATED = 3; // same-theme siblings surfaced alongside the primary match
const MAX_TOKENS = 1024; // the model now writes one paragraph, not a whole answer

export const runtime = "nodejs";

// ---------------------------------------------------------------------------
// Rate limiting (optional): 10 requests / minute / IP.
// If Upstash env vars are absent we log a warning and skip limiting so that
// local development still runs without a Redis instance.
// ---------------------------------------------------------------------------
let ratelimit: Ratelimit | null = null;
if (redis) {
  ratelimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(10, "60 s"),
    prefix: "airpal-data-explorer",
    analytics: false,
  });
} else {
  console.warn(
    "[api/search] UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN not set — rate limiting and the question log are DISABLED. Do not run like this in production."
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
// What the model sees.
//
// Only what it needs in order to CHOOSE. Every fact it might otherwise
// paraphrase — the output form, the data requirements, the readiness — is
// resolved from the data after it answers, so the same capability is described
// identically on every request and nothing can be embellished.
// ---------------------------------------------------------------------------
const CAPABILITIES_JSON = JSON.stringify(
  CELLS.map(({ id, row, column, what_it_is, decision_enabled }) => ({
    id,
    row,
    column,
    what_it_is,
    decision_enabled,
  }))
);

const EXPLAINERS_JSON = JSON.stringify(
  EXPLAINERS.map(({ id, title, summary, question_forms }) => ({
    id,
    title,
    summary,
    answers_questions_like: question_forms,
  }))
);

const PLAYBOOKS_JSON = JSON.stringify(
  PLAYBOOKS.map(({ id, title, question, steps }) => ({
    id,
    title,
    question,
    step_count: steps.length,
  }))
);

const SYSTEM_PROMPT = `You are the answer engine behind "AirPal Data Analytics", a pre-sales tool that shows airport commercial teams what AirPal's airport-data platform can tell them.

You answer ONLY from the three fixed catalogues below. Never invent, extrapolate, or assume anything that is not in them.

## 1. CAPABILITIES — what AirPal can measure
Each is one cell of a matrix: a movement metric (row) crossed with a data source (column).
${CAPABILITIES_JSON}

## 2. EXPLAINERS — how the platform works
Authored articles answering questions about method, not about what can be measured.
${EXPLAINERS_JSON}

## 3. PLAYBOOKS — ordered sequences of capabilities that answer a broad commercial goal
${PLAYBOOKS_JSON}

## How to answer
You are in a conversation. Use earlier turns for context, but answer the LATEST user message. Report by calling the "report_answer" tool, choosing exactly one "kind":

- "capability" — the user asked what AirPal can measure, and one capability is the closest match. Set matched_id to that capability's id.
- "playbook" — the user asked a broad commercial goal that genuinely needs several capabilities in sequence ("how do I raise retail revenue?", "how do I set lease prices?"). Set matched_id to the playbook id. Prefer a single capability when the question is specific; use a playbook only when one capability would be an incomplete answer.
- "explainer" — the user asked how something works, how data is collected, how accurate it is, what they must supply, what it costs them, about privacy or GDPR, what they get on day one, or what a term means. Set matched_id to the explainer id.
- "inventory" — the user described the data THEY already hold and asked what it unlocks ("we only have till data and our flight system — what could you tell us?"). Set available_sources to the data sources they mentioned, in their own words. Leave matched_id empty.
- "none" — a LAST RESORT, for a question the catalogues genuinely do not cover (aircraft maintenance, payroll, weather). Before choosing it, look through all three catalogues again: if a capability, explainer or playbook answers the question even partly, choose that kind instead. If you find yourself about to nominate a closely-related capability as "nearest", that capability was probably the answer — return it as "capability". Leave matched_id empty.

Then write "why_it_matters": one short paragraph in the third person, about what an airport Head of Commercial can do with it. Say "the commercial team" or "the Head of Commercial". Never "you" or "your" — the browse catalogue is written in the third person, so the same capability must read the same way whether it is asked for or browsed to.
- For "capability": the commercial decision it enables, grounded in that capability's decision_enabled.
- For "playbook": why these steps in this order answer their goal.
- For "explainer": a one-line framing of what the article covers. Keep it brief — the article body speaks for itself.
- For "inventory": a brief, encouraging read of what their position allows.
- For "none": say plainly that it is outside AirPal's current data model, and describe in words the nearest ground AirPal DOES cover. Put the ids of the 1-2 closest real capabilities in "nearest_ids" — the tool renders their names beneath your paragraph. ALWAYS give at least one id, however far the question sits from the catalogue: a no-match must still leave the reader somewhere to go, and there is always a closest capability.

## Tone and truthfulness
Concrete and commercial, as if briefing an airport Head of Commercial. No hedging, no apologies, no meta-commentary.

Never write a capability's "<metric> × <source>" name in your prose. Refer to capabilities only by putting their ids in the tool's id fields; every name shown to the user is resolved from the catalogue and rendered for you. A name you type can silently invert the two axes and describe a capability that does not exist — an id cannot.

AirPal measures a panel of passengers who use the AirPal app — not every passenger in the terminal. Speak in shares, rates, ratios and trends. Never promise absolute passenger head counts. (Revenue from till data is the exception: that is a complete record, not a sample.)

Never state what a capability's output looks like, what data it requires, or how ready it is — those are attached automatically after you answer. Do not describe them yourself.`;

// Structured-output tool: the model returns a schema-validated object, so we
// never parse free-text JSON (which occasionally arrives malformed).
const ANSWER_TOOL: Anthropic.Tool = {
  name: "report_answer",
  description:
    "Report the single best answer to the user's latest question, chosen from the fixed catalogues of capabilities, explainers and playbooks.",
  input_schema: {
    type: "object",
    properties: {
      kind: {
        type: "string",
        enum: ["capability", "explainer", "playbook", "inventory", "none"],
        description:
          "Which catalogue answers the latest question, or 'none' if nothing does.",
      },
      matched_id: {
        type: "string",
        description:
          "The exact id of the matched capability, explainer or playbook. Empty string for kind 'inventory' or 'none'.",
      },
      available_sources: {
        type: "array",
        items: { type: "string" },
        description:
          "Only for kind 'inventory': the data sources the user said they already have, in their own words. Empty array otherwise.",
      },
      nearest_ids: {
        type: "array",
        items: { type: "string" },
        description:
          "For kind 'none': the exact ids of the 1-2 closest capabilities that ARE covered — never empty, always at least one. The tool renders their names, so never write capability names in prose. Empty array for every other kind.",
      },
      why_it_matters: {
        type: "string",
        description:
          "One short paragraph addressed to an airport Head of Commercial, following the rules for the chosen kind.",
      },
    },
    required: [
      "kind",
      "matched_id",
      "available_sources",
      "nearest_ids",
      "why_it_matters",
    ],
  },
};

// ---------------------------------------------------------------------------
// Shapes
// ---------------------------------------------------------------------------
// `AnswerKind` is imported from lib/question-log, which records it — one
// declaration, so the log and the response contract cannot drift apart.
const ANSWER_KINDS: AnswerKind[] = [
  "capability",
  "explainer",
  "playbook",
  "inventory",
  "none",
];

interface ModelResult {
  kind: AnswerKind;
  matched_id: string | null;
  available_sources: string[];
  /** Only for kind "none": ids of the closest covered capabilities. */
  nearest_ids: string[];
  why_it_matters: string;
}

interface RelatedCapability {
  id: string;
  name: string;
}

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

/**
 * Superset of the previous contract — every field the old client read is still
 * present and still means the same thing, so nothing breaks.
 */
interface SearchResult {
  kind: AnswerKind;
  can_answer: boolean;
  matched_id: string | null;
  matched_capability: string | null;
  output_form: string;
  data_needed: string[];
  /** Illustrative worked scenarios; empty for non-capability answers. */
  examples: string[];
  why_it_matters: string;
  related: RelatedCapability[];
  readiness: Readiness | null;
  explainer: ExplainerPayload | null;
  playbook: PlaybookPayload | null;
  inventory: Inventory | null;
}

type ChatRole = "user" | "assistant";
interface ChatMessage {
  role: ChatRole;
  content: string;
}

// Coerce an untrusted object (tool input, or parsed text) into ModelResult.
function normalizeModel(parsed: unknown): ModelResult {
  const p = (parsed ?? {}) as Partial<ModelResult>;
  const kind =
    typeof p.kind === "string" && (ANSWER_KINDS as string[]).includes(p.kind)
      ? (p.kind as AnswerKind)
      : "none";
  return {
    kind,
    matched_id: typeof p.matched_id === "string" ? p.matched_id : null,
    available_sources: Array.isArray(p.available_sources)
      ? p.available_sources.filter((s): s is string => typeof s === "string")
      : [],
    nearest_ids: Array.isArray(p.nearest_ids)
      ? p.nearest_ids.filter((s): s is string => typeof s === "string")
      : [],
    why_it_matters:
      typeof p.why_it_matters === "string" ? p.why_it_matters : "",
  };
}

// Fallback only: if the model ever returns text instead of a tool call, strip
// stray markdown fences / prose and parse the first JSON object.
function parseModelJson(raw: string): ModelResult {
  let text = raw.trim();

  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch) {
    text = fenceMatch[1].trim();
  }

  if (!text.startsWith("{")) {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      text = text.slice(start, end + 1);
    }
  }

  return normalizeModel(JSON.parse(text));
}

// ---------------------------------------------------------------------------
// Resolve the model's choice against the data. The model supplies ids and one
// paragraph; everything else here comes from matrix.json, so a wrong id degrades
// to "no match" rather than producing an invented answer.
// ---------------------------------------------------------------------------
function emptyResult(kind: AnswerKind, why: string): SearchResult {
  return {
    kind,
    can_answer: false,
    matched_id: null,
    matched_capability: null,
    output_form: "",
    data_needed: [],
    examples: [],
    why_it_matters: why,
    related: [],
    readiness: null,
    explainer: null,
    playbook: null,
    inventory: null,
  };
}

function resolve(model: ModelResult): SearchResult {
  const base = emptyResult(model.kind, model.why_it_matters);

  if (model.kind === "capability") {
    const cell = model.matched_id ? CELL_BY_ID.get(model.matched_id) : undefined;
    if (!cell) return emptyResult("none", model.why_it_matters);
    return {
      ...base,
      can_answer: true,
      matched_id: cell.id,
      matched_capability: capabilityName(cell),
      output_form: cell.output_form,
      data_needed: plainDependencies(cell),
      // Illustrative, with invented figures — the client must label them.
      examples: cell.examples,
      related: relatedFor(cell, MAX_RELATED),
      readiness: readinessFor(cell),
    };
  }

  if (model.kind === "explainer") {
    const article = model.matched_id
      ? EXPLAINER_BY_ID.get(model.matched_id)
      : undefined;
    if (!article) return emptyResult("none", model.why_it_matters);
    return {
      ...base,
      can_answer: true,
      matched_id: article.id,
      explainer: {
        id: article.id,
        title: article.title,
        summary: article.summary,
        body: article.body,
      },
      // Point back into the catalogue so an explainer is never a dead end.
      related: article.related_capabilities
        .map((id) => CELL_BY_ID.get(id))
        .filter((c): c is NonNullable<typeof c> => Boolean(c))
        .map((c) => ({ id: c.id, name: capabilityName(c) })),
    };
  }

  if (model.kind === "playbook") {
    const play = model.matched_id
      ? PLAYBOOK_BY_ID.get(model.matched_id)
      : undefined;
    if (!play) return emptyResult("none", model.why_it_matters);
    const steps = play.steps
      .map((s) => {
        const cell = CELL_BY_ID.get(s.capability_id);
        if (!cell) return null; // defensive: unknown id is dropped, never shown
        return {
          id: cell.id,
          name: capabilityName(cell),
          why: s.why,
          readiness: readinessFor(cell),
        };
      })
      .filter((s): s is PlaybookStepPayload => s !== null);

    if (steps.length === 0) return emptyResult("none", model.why_it_matters);
    return {
      ...base,
      can_answer: true,
      matched_id: play.id,
      playbook: {
        id: play.id,
        title: play.title,
        question: play.question,
        steps,
      },
    };
  }

  if (model.kind === "inventory") {
    const sources = normalizeSources(model.available_sources);
    return {
      ...base,
      can_answer: true,
      inventory: inventoryFor(sources),
    };
  }

  // kind "none". The model nominates the closest covered capabilities by id and
  // the names are resolved here, so a no-match can point somewhere useful
  // without the model ever typing a capability name. An id that doesn't exist
  // is silently dropped rather than shown.
  return {
    ...base,
    related: model.nearest_ids
      .map((id) => CELL_BY_ID.get(id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .slice(0, MAX_RELATED)
      .map((c) => ({ id: c.id, name: capabilityName(c) })),
  };
}

// ---------------------------------------------------------------------------
// Guard: the model is instructed never to write a capability name in prose,
// because a typed name can invert the two axes — "Zone Footfall" is a metric,
// not a data source — and so describe a capability that does not exist. Ids
// cannot do that. This catches any slip and puts it in the server log, rather
// than rewriting the paragraph: a half-edited sentence in front of an airport
// executive is worse than the original mistake.
// ---------------------------------------------------------------------------
const ROW_NAMES = [...new Set(CELLS.map((c) => c.row))].sort(
  (a, b) => b.length - a.length
);
const COLUMN_NAMES = [...new Set(CELLS.map((c) => c.column))].sort(
  (a, b) => b.length - a.length
);
const REAL_NAMES = new Set(CELLS.map(capabilityName));

/** Every "<something> × <something>" in the prose that is not a real capability. */
function unresolvableNames(prose: string): string[] {
  const stray: string[] = [];
  for (let i = 0; i < prose.length; i++) {
    if (prose[i] !== "×") continue;
    const left = prose.slice(Math.max(0, i - 70), i).trim();
    const right = prose.slice(i + 1).replace(/^\s+/, "");
    const row = ROW_NAMES.find((r) => left.endsWith(r));
    const column = COLUMN_NAMES.find((c) => right.startsWith(c));
    if (row && column && REAL_NAMES.has(`${row} × ${column}`)) continue;
    stray.push(`…${left.slice(-40)} × ${right.slice(0, 40)}…`);
  }
  return stray;
}

function wordCount(s: string): number {
  const t = s.trim();
  return t ? t.split(/\s+/).length : 0;
}

/** What the question log records as the human-readable match. */
function matchedLabel(r: SearchResult): string | null {
  if (r.kind === "capability") return r.matched_capability;
  if (r.kind === "explainer") return r.explainer?.title ?? null;
  if (r.kind === "playbook") return r.playbook?.title ?? null;
  return null;
}

/**
 * A random per-thread id minted by the browser, used only to group follow-up
 * questions in the log. Sanitised and bounded because it is untrusted input;
 * absent on the legacy single-turn shape.
 */
function readConversationId(body: unknown): string | null {
  const raw = (body as { conversationId?: unknown })?.conversationId;
  if (typeof raw !== "string") return null;
  const clean = raw.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
  return clean.length > 0 ? clean : null;
}

// Accepts either the conversational shape { messages: [...] } or the legacy
// single-turn shape { query: "..." }. Returns validated chat messages or an
// error string.
function readMessages(
  body: unknown
): { messages: ChatMessage[] } | { error: string } {
  const b = body as { messages?: unknown; query?: unknown };

  // Legacy single-turn form.
  if (b?.messages === undefined && typeof b?.query === "string") {
    const q = b.query;
    if (q.trim().length === 0)
      return { error: "A non-empty 'query' string is required." };
    if (q.length > MAX_CHARS) return { error: "Query is too long." };
    if (wordCount(q) > MAX_WORDS)
      return { error: `Query must be ${MAX_WORDS} words or fewer.` };
    return { messages: [{ role: "user", content: q }] };
  }

  if (!Array.isArray(b?.messages) || b.messages.length === 0) {
    return {
      error: "A non-empty 'messages' array (or a 'query' string) is required.",
    };
  }
  if (b.messages.length > MAX_MESSAGES) {
    return { error: `Conversation is too long (max ${MAX_MESSAGES} messages).` };
  }

  const messages: ChatMessage[] = [];
  for (const m of b.messages) {
    const mm = m as { role?: unknown; content?: unknown };
    if (
      (mm.role !== "user" && mm.role !== "assistant") ||
      typeof mm.content !== "string"
    ) {
      return {
        error:
          "Each message must have a role of 'user' or 'assistant' and string content.",
      };
    }
    if (mm.role === "user") {
      if (mm.content.length > MAX_CHARS) {
        return { error: "Each question is too long." };
      }
      if (wordCount(mm.content) > MAX_WORDS) {
        return { error: `Each question must be ${MAX_WORDS} words or fewer.` };
      }
    }
    messages.push({ role: mm.role, content: mm.content });
  }

  const last = messages[messages.length - 1];
  if (last.role !== "user" || last.content.trim().length === 0) {
    return { error: "The latest message must be a non-empty user question." };
  }

  return { messages };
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

    const read = readMessages(body);
    if ("error" in read) {
      return NextResponse.json({ error: read.error }, { status: 400 });
    }
    const { messages } = read;

    // --- Rate limit --------------------------------------------------------
    // An Upstash outage must not take the tool down. This is a pre-sales asset:
    // a demo that answers nothing in front of an airport executive costs more
    // than an unmetered window, so the limiter fails OPEN.
    //
    // Only the infrastructure call is guarded, and the 429 is returned outside
    // the try. Wrapping the whole block would mean a single Redis wobble
    // silently disabled rate limiting altogether — turning a rare outage into a
    // permanent hole.
    let overLimit: { limit: number; remaining: number; reset: number } | null =
      null;
    if (ratelimit) {
      try {
        const result = await ratelimit.limit(getClientIp(req));
        if (!result.success) {
          overLimit = {
            limit: result.limit,
            remaining: result.remaining,
            reset: result.reset,
          };
        }
      } catch (err) {
        // Serving unlimited is the deliberate trade-off — log loudly so the
        // window is visible in Vercel's logs rather than passing silently.
        console.error(
          "[api/search] Rate limiter unavailable — serving WITHOUT a limit:",
          err instanceof Error ? err.message : "unknown error"
        );
      }
    }

    if (overLimit) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please try again in a moment." },
        {
          status: 429,
          headers: {
            "X-RateLimit-Limit": String(overLimit.limit),
            "X-RateLimit-Remaining": String(overLimit.remaining),
            "X-RateLimit-Reset": String(overLimit.reset),
          },
        }
      );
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

    // --- Call the model (forced structured output) -------------------------
    const anthropic = new Anthropic({ apiKey });
    const startedAt = Date.now();

    const message = await anthropic.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: SYSTEM_PROMPT,
      tools: [ANSWER_TOOL],
      tool_choice: { type: "tool", name: ANSWER_TOOL.name },
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
    });

    // Prefer the schema-validated tool input; fall back to text parsing.
    const toolUse = message.content.find(
      (b): b is Anthropic.ToolUseBlock =>
        b.type === "tool_use" && b.name === ANSWER_TOOL.name
    );

    let model: ModelResult;
    if (toolUse) {
      model = normalizeModel(toolUse.input);
    } else {
      const rawText = message.content
        .filter((b): b is Anthropic.TextBlock => b.type === "text")
        .map((b) => b.text)
        .join("")
        .trim();
      if (!rawText) throw new Error("Model returned no usable content.");
      model = parseModelJson(rawText);
    }

    // --- Resolve against the data (never trust a hallucinated id) ----------
    const result = resolve(model);

    // Names are meant to come from ids alone; surface any that didn't.
    const stray = unresolvableNames(result.why_it_matters);
    if (stray.length > 0) {
      console.warn(
        "[api/search] Model wrote capability name(s) in prose that do not resolve:",
        stray.join(" | ")
      );
    }

    // --- Record the question -----------------------------------------------
    // Runs after the response is flushed, so it costs the user nothing. It also
    // cannot fail the request: logQuestion swallows its own errors.
    const question = messages[messages.length - 1].content;
    after(
      logQuestion({
        ts: new Date().toISOString(),
        conversation: readConversationId(body),
        turn: messages.filter((m) => m.role === "user").length,
        question,
        kind: result.kind,
        can_answer: result.can_answer,
        matched_id: result.matched_id,
        matched: matchedLabel(result),
        ms: Date.now() - startedAt,
      })
    );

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
