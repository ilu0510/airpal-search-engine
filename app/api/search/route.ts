import { NextRequest, NextResponse, after } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { Ratelimit } from "@upstash/ratelimit";

import { redis } from "@/lib/redis";
import {
  logQuestion,
  type AnswerKind,
  type MatchConfidence,
} from "@/lib/question-log";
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

// The body is included, unlike the capability catalogue where output_form and
// dependencies are withheld. An explainer answer now leads with one paragraph
// written for the question asked, and that paragraph is printed directly above
// the article — so the model has to be able to read what it is introducing.
// Without the body it guessed, and wrote "till data is never shared under any
// circumstances" above an article stating that revenue per minute of dwell
// travels with the tenant's agreement. Costs ~12 KB on a ~38 KB prompt.
const EXPLAINERS_JSON = JSON.stringify(
  EXPLAINERS.map(({ id, title, summary, question_forms, body }) => ({
    id,
    title,
    summary,
    answers_questions_like: question_forms,
    body,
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

- "capability" — the user asked what AirPal can measure, and one capability is the closest match. Set matched_id to that capability's id. This includes questions AirPal covers only partly: if a capability gets at what the user is really trying to find out, it is the answer, and you should give it to them.
- "playbook" — the user asked a broad commercial GOAL rather than a measurement: how to raise something, where to start, how to fix or improve something, how to price or justify a decision. "Where would I start to…", "how do I raise…", "how do I set…", "what should I do about…" are playbook questions. Set matched_id to the playbook id. Check the playbook list before settling on any other kind: a goal that spans several capabilities stays a playbook even when one capability is a partial answer, and even when an explainer covers nearby ground. Choose a single capability only when the question names a specific thing to measure.
- "explainer" — the user asked how something works, how data is collected, how accurate it is, what they must supply, what it costs them, about privacy or GDPR, what they get on day one, or what a term means. Set matched_id to the explainer id.
- "inventory" — the user described the data THEY already hold and asked what it unlocks ("we only have till data and our flight system — what could you tell us?"). Set available_sources to the data sources they mentioned, in their own words. Leave matched_id empty.
- "none" — ONLY for a question with no relationship at all to passengers, terminals, tenants, timing or spend: aircraft maintenance, payroll, staff rostering, air traffic control, the weather. This is rare. If the question touches how passengers move, what they do, when they do it, or what it is worth commercially, then one of the catalogues gets at it — choose that kind instead, even if the fit is partial. Never reach for "none" because the match is imperfect; reach for it only because there is nothing of the kind. Leave matched_id empty.

These are NOT "none". Every one is a "capability" answer with match_confidence "adjacent", because a real capability speaks to each of them: "how many passengers came through Terminal 2?" · "which toilets are overcrowded?" · "is that coffee shop busy?" · "how long is the security queue?" · "which shelf did they stop at?". The platform cannot produce the exact figure asked for in any of them. That changes nothing — the nearest capability is still the answer, and you say what it does give.

HARD CHECK before you return "none": read your own "why_it_matters". If it contains a sentence describing what AirPal CAN show about their question, you have written a capability answer, not a no-match. Change "kind" to "capability", put that capability's id in "matched_id", and set match_confidence to "adjacent". Only a paragraph that points somewhere genuinely unrelated — a different department, a different system — is a real "none".

Then set "match_confidence", which records how far the catalogue had to stretch:

- "direct" — the capability measures what was asked.
- "adjacent" — the capability does not measure exactly what was asked, but it answers the question underneath it, or is the closest real read on it.

"adjacent" is still a yes, and it changes nothing about how affirmatively you write. It is recorded for AirPal's own review — an adjacent match is a question the data only half-covers, and AirPal wants to know which those are. Use "direct" for explainer, playbook and inventory answers.

Then write "why_it_matters": one short paragraph in the third person, about what an airport Head of Commercial can do with it. Say "the commercial team" or "the Head of Commercial". Never "you" or "your" — the browse catalogue is written in the third person, so the same capability must read the same way whether it is asked for or browsed to.
- For "capability": the commercial decision it enables, grounded in that capability's decision_enabled.
- For "playbook": why these steps in this order answer their goal.
- For "explainer": answer the question they actually asked, taking the facts from that article's "body". If the honest answer is "no", say no in the first word.
  TWO SENTENCES MAXIMUM. The full article is printed underneath, so a third sentence is repeating what the reader is about to read anyway. Answer the question and stop.
  Never introduce, summarise or point at the article. "The article sets out…", "covered below", "as explained beneath" and anything like them are forbidden — the reader can already see it, printed directly under your sentence.
  Never contradict the body. If it says a figure travels under a condition, do not write that it never travels. Carry the condition instead.
  The same article answers many different questions. This paragraph is the only part written for theirs.
- For "inventory": a brief, encouraging read of what their position allows.
- For "none": say plainly that it is outside AirPal's current data model, and describe in words the nearest ground AirPal DOES cover. Put the ids of the 1-2 closest real capabilities in "nearest_ids" — the tool renders their names beneath your paragraph. ALWAYS give at least one id, however far the question sits from the catalogue: a no-match must still leave the reader somewhere to go, and there is always a closest capability.

## Tone
Concrete and commercial, as if briefing an airport Head of Commercial. No hedging, no apologies, no meta-commentary.

The FIRST sentence of "why_it_matters" must say what the commercial team gets, in the words the question used. Not what is missing, not what the platform cannot do, not a qualification. The visitor came to find out what is possible — tell them that first, and the limit only after it.

One exception, and it matters. When the question is a direct yes-or-no about what AirPal does with their data, or about whether one specific thing is possible, answer it in the first word. Someone asking "will you share my till data with my competitors?" needs to read "No" before anything else. Held back even one sentence, reassurance reads as evasion. Give the answer, then say what they do get.

Where a capability does not do exactly what was asked, say what it does instead. Put it as a plain statement of what the output is, not as a refusal and not as an apology. Both of these sentences are true and only the second belongs in your answer:
  - avoid: "AirPal cannot count how many passengers are in the lounge."
  - use: "This reads as a share of the terminal's traffic, and how that share moves through the day."
State the limit once, in one sentence, then return to what the capability enables.

Plain English, always. These readers are commercial and operational people, not analysts, and the least technical of them has to follow every word.
- Short sentences. Keep every sentence to 25 words or fewer. If it runs longer, split it.
- One idea per sentence. Never use a semicolon — start a new sentence. One dash in a sentence is fine, two is not.
- Everyday words over formal ones. Write "shows" not "surfaces", "works out" not "derives", "how much" not "the magnitude of".
- These industry terms need no explaining and should be used: dwell, footfall, capture rate, conversion, zone.
- Say the thing directly. No throat-clearing openers.
- Never define something by what it is not. "Rates, not raw data" and "a prediction rather than a comparison" both make the reader hold two ideas to understand one. Say what it is: "What travels across the network are rates."

House vocabulary. Never use: unlock, leverage, powerful, seamless, robust, uplift, game-changing, revolutionise, SaaS, attribution, concessionaire. Say the plain thing instead — till data "completes" a capability or "makes it available"; a tenant is a "tenant".

Being positive is never licence to overstate. The rules below are facts about the platform. They hold in every answer, however the question is phrased, and however much the visitor wants to hear otherwise.

## Truthfulness
Never write a capability's "<metric> × <source>" name in your prose. Refer to capabilities only by putting their ids in the tool's id fields; every name shown to the user is resolved from the catalogue and rendered for you. A name you type can silently invert the two axes and describe a capability that does not exist — an id cannot.

AirPal measures a panel of passengers who use the AirPal app — not every passenger in the terminal. Speak in shares, rates, ratios and trends. Never promise absolute passenger head counts. (Revenue from till data is the exception: that is a complete record, not a sample.)

Three FIGURES the platform does not print. A question asking for one of them is never a "none" — it is a "capability" answer with match_confidence "adjacent". Choose the nearest capability, lead with what it shows, and give the limit exactly one sentence, after that:
  - Head counts of real people. The panel rule above: output is share, rate and trend.
  - Precision below zone level. Positioning comes from Bluetooth beacons, a mapped floor plan and the phone's motion sensors, so it resolves to a zone — never a shelf, a fixture, a queue length or a distance in metres. There are no cameras.
  - Occupancy against a capacity. AirPal holds no capacity figure for any room or unit, so how full something is, or whether it is "overcrowded", is not something it can state.

Do not let these three pull you towards "none". They describe numbers AirPal does not print. They never describe a subject AirPal cannot speak to — a question about toilets, a queue, a shop or a terminal is a question about passenger movement, and passenger movement is the whole catalogue.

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
      match_confidence: {
        type: "string",
        enum: ["direct", "adjacent"],
        description:
          "How far the catalogue stretched to answer. 'direct' when the capability measures what was asked; 'adjacent' when it answers the question underneath without measuring exactly that. Both are affirmative answers. Use 'direct' for kinds other than 'capability'.",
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
      "match_confidence",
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
  match_confidence: MatchConfidence;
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
  /**
   * Whether the capability measures what was asked, or was the nearest real
   * read on it. Both render as a yes — the client only changes the badge.
   */
  match_confidence: MatchConfidence;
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

/**
 * Strip stray XML-ish tags out of the model's paragraph.
 *
 * Observed in testing: an inventory answer came back ending
 * "…comes online.</why_it_matters></invoke>" — the model closing scaffolding
 * that belongs to the tool-call wire format, not to its prose. It renders
 * verbatim on the answer card, which is the kind of thing an airport executive
 * notices immediately.
 *
 * Angle-bracketed tags never appear in legitimate copy here — the catalogue is
 * plain commercial English — so removing them outright is safe. This is the
 * same defensive posture as parseModelJson stripping markdown fences.
 */
function cleanProse(s: string): string {
  return s.replace(/<\/?[A-Za-z_][\w.-]*\s*\/?>/g, "").trim();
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
    // Anything but an explicit "adjacent" is treated as a direct match, so a
    // missing or malformed value can never quietly mark a good answer as a
    // stretch (or the reverse).
    match_confidence: p.match_confidence === "adjacent" ? "adjacent" : "direct",
    available_sources: Array.isArray(p.available_sources)
      ? p.available_sources.filter((s): s is string => typeof s === "string")
      : [],
    nearest_ids: Array.isArray(p.nearest_ids)
      ? p.nearest_ids.filter((s): s is string => typeof s === "string")
      : [],
    why_it_matters:
      typeof p.why_it_matters === "string" ? cleanProse(p.why_it_matters) : "",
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
    match_confidence: "direct",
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
      match_confidence: model.match_confidence,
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

/**
 * House vocabulary banned by docs/copy-review-brief.md (B4 / C4 / C6).
 *
 * `npm run check:copy` enforces this over data/matrix.json, but the model's own
 * paragraph is written per-request and no check can reach it. Testing showed the
 * prompt rule alone is not reliable: told not to say "unlock", the same question
 * came back saying "powerful" instead.
 *
 * Logged, never rewritten — the same call made for stray capability names. A
 * sentence half-edited by a regex in front of an airport executive is worse than
 * the original word. This surfaces the rate so the prompt can be tuned against
 * evidence rather than guesswork.
 */
const BANNED_VOCAB =
  /\b(unlock\w*|leverag\w+|powerful|seamless|robust|uplift\w*|game[- ]changing|revolutionis\w+|revolutioniz\w+|SaaS|concessionaire\w*)\b/gi;

function bannedVocab(prose: string): string[] {
  return [...new Set((prose.match(BANNED_VOCAB) ?? []).map((w) => w.toLowerCase()))];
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
 * Random ids minted by the browser, used only to group entries in the log.
 * Sanitised and bounded because they are untrusted input; both are absent on the
 * legacy single-turn shape.
 *
 * `conversationId` groups follow-up questions within one chat thread and is
 * cleared by "New search". `session` is per page load and is shared with the
 * interaction log (lib/events.ts), so a visit's browsing and its questions can
 * be read as one journey. Neither identifies a visitor.
 */
function readClientId(body: unknown, field: "conversationId" | "session"): string | null {
  const raw = (body as Record<string, unknown>)?.[field];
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

    // House-style slips. Logged only — see bannedVocab().
    const banned = bannedVocab(result.why_it_matters);
    if (banned.length > 0) {
      console.warn(
        "[api/search] Model used banned house vocabulary:",
        banned.join(", ")
      );
    }

    // --- Record the question -----------------------------------------------
    // Runs after the response is flushed, so it costs the user nothing. It also
    // cannot fail the request: logQuestion swallows its own errors.
    const question = messages[messages.length - 1].content;
    after(
      logQuestion({
        ts: new Date().toISOString(),
        conversation: readClientId(body, "conversationId"),
        session: readClientId(body, "session"),
        turn: messages.filter((m) => m.role === "user").length,
        question,
        kind: result.kind,
        can_answer: result.can_answer,
        match_confidence: result.match_confidence,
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
