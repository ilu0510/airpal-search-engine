# CLAUDE.md — AirPal Data Analytics

Project-level guidance for Claude Code working in this repository. Read this
first. It captures **what we're building, why, and the decisions already made**
so you don't re-derive them or contradict them.

---

## 1. What this is

**AirPal Data Analytics** is a **pre-sales / pitch tool.** Its job is to give
**airport authorities** a clear, high-level overview of the data-analytics
capabilities of AirPal (AirPal's passenger app + analytics platform), so they
understand the value and buy in.

- The audience is being **pitched to**. Capabilities are **aspirational** — they
  describe what AirPal *could* deliver, including what data would need to be
  collected. This is not an operational dashboard and shows **no real airport
  data**.
- It is **one product with two coexisting components** (NOT a two-stage
  roadmap — both ship together):
  1. **AI search** — the user chats with an agent that surfaces the closest
     matching analytics capability, so they can find what they want without
     being overwhelmed.
  2. **Free-explore feature database** — the user browses the *entire* catalogue
     of capabilities themselves, no AI involved.

> Historical note: earlier conversations called these "phase 1 / phase 2." They
> are **components**, not phases. Both are in scope for v1.

### Audience (all four tiers)

Commercial decision-makers (Head of Commercial, CCO), airport C-suite, technical
/ data evaluators, and operations leaders.

**Design consequence:** default every view to the **high-level, non-technical
story**; reveal technical detail (data needed, dependencies, the metric × source
mechanics) **only on demand** via progressive disclosure. Never show everything
at once.

---

## 2. Non-negotiable principles

1. **`data/matrix.json` is the single source of truth.** The AI answers **only**
   from it and **never invents, extrapolates, or assumes** a capability that
   isn't in the matrix. If nothing matches, say so and point to the nearest real
   capabilities — never fabricate one.
2. **Clarity above all.** This is the #1 product requirement. If a choice trades
   cleverness for clarity, choose clarity.
3. **Minimal, purposeful controls.** Every button must earn its place. Prefer
   fewer, well-chosen controls over feature-dense UI. No toggle/switch/filter
   exists unless it clearly serves the user.
4. **Value first, mechanics on demand.** Lead with the commercial outcome; the
   metric × source machinery and data dependencies are secondary detail.
5. **No fabricated data.** Capabilities are described in **words only** — no
   mocked charts, no dummy numbers. (See §5.)
6. **Internal fields stay internal.** The matrix's `difficulty` and `note`
   fields are analyst metadata and are **never shown to users** (a `note` may
   say "largely redundant with X" — that must never reach a prospect).
7. **Beautiful, clean, functional.** The UI must look premium and on-brand — this
   is a sales asset shown to executives.

---

## 3. The two components

### 3a. AI search (conversational)

- **Behaviour:** feels like a chat — the user can refine and ask follow-ups, and
  the agent remembers the conversation — but **every exchange resolves to a
  concrete capability**, not open-ended discussion.
- **Result shape:** surface **one primary capability prominently, plus a few
  (2–3) quietly-listed related capabilities** the user can tap to pivot to.
  Aids discovery without overwhelming.
- The **"related" capabilities should come from the same outcome theme** as the
  primary match (see §3b) — this is where the two components reinforce each
  other.
- **Out-of-scope queries:** state plainly that it's outside AirPal's current data
  model and name the 1–2 closest real capabilities. Stay commercial in tone; no
  hedging, apologies, or meta-commentary.

### 3b. Free-explore feature database

- **Primary organisation: grouped by OUTCOME / value theme** — i.e. by the
  commercial *question* a capability answers (e.g. "Tenant & lease performance,"
  "Passenger flow & routing," "Gamification ROI," "Security's impact on
  revenue"). This is value-first and lets a decision-maker self-identify their
  problem in seconds.
- **Each capability lives in exactly ONE primary theme.** No duplication across
  themes — duplication is the enemy of clarity.
- **The metric × source framing is demoted to progressive detail.** Flow:
  outcome theme → capability card (plain-language value headline) → tap → detail
  panel that *then* reveals "what it measures / data needed / metric × source."
- **No separate matrix-grid view in v1.** The dense grid (12 metrics × 9
  sources) is an engineering view and is not the primary browse experience.

> **Taxonomy status: authored ✅.** The theme taxonomy has been derived from the
> `decision_enabled` text and applied to the data: `data/matrix.json` now carries
> **6 themes in `meta.outcome_themes`** and a **`theme` field on all 83 cells**
> (each assigned exactly one). The rationale and full assignment live in
> `docs/outcome-themes.md`. **Built ✅:** the free-explore database
> (`app/CapabilitiesExplorer.tsx`) now groups by these themes with the
> value-area → cards → detail drill. Read `theme` from the data — don't re-derive it.

---

## 4. Domain model — `data/matrix.json`

The matrix is a grid of **movement/behaviour metrics (rows) × data sources
(columns)**. Each existing cell is one capability. **Not every row×column combo
exists** (~70 cells total).

- **Rows (metrics):** Zone Footfall, Zone Dwell Time, Traffic Heatmap, Dwell
  Heatmap, Pathway Flow, Peak/Off-Peak, Store Entry/Capture Rate, Active/Passive
  Engagement, App Search Queries, Challenge Completions, Navigation Requests,
  Commerce Interactions.
- **Columns (sources):** *airport feeds* — Flight (FIDS), Gate, POS, Security;
  *AirPal-native app signals* — App Search Queries, Challenge Completions,
  Navigation Requests, Commerce Interaction, Active/Passive Engagement.

**Cell fields:**

| Field | Shown to user? | Purpose |
|-------|----------------|---------|
| `id` | no | stable key |
| `row`, `column` | as detail | the metric × source identity (`"<row> × <column>"`) |
| `theme` | as navigation | the one outcome theme it belongs to |
| `what_it_is` | yes | what the capability measures |
| `output_form` | yes | **authored** — one sentence describing what the buyer would see |
| `examples[]` | yes — **behind a disclosure, and labelled illustrative** | exactly 2 worked scenarios; see §5 |
| `decision_enabled` | yes | the commercial decision it enables (**and the source for authoring outcome themes**) |
| `dependencies[]` | yes (plain-language) | data that would need collecting |

> **`difficulty` and `note` no longer live in `matrix.json`.** They are in
> **`data/internal-notes.json`**, keyed by capability id. `matrix.json` is
> imported by a *client* component, so everything in it is shipped to the browser
> and readable in devtools — on a public, no-auth site that meant a prospect could
> read "largely redundant with X". Nothing under `app/` may import
> `internal-notes.json`. `npm run check:data` fails if either field reappears in
> `matrix.json`.

**Also in `meta`** (all authored once, so nothing is paraphrased per-request):
`requirement_classes` (app / beacons / feed), `dependency_requirements` (each of
the 16 canonical dependencies → one class), and `dependency_plain_language` (each
dependency rewritten for a non-technical reader).

**Two further top-level arrays:**

- **`explainers[]`** — 8 authored "how it works" articles (`id`, `title`,
  `summary`, `question_forms[]`, `body`, `related_capabilities[]`). These answer
  method questions — how positioning works, what is and isn't measured, privacy,
  what the airport supplies, accuracy, day-one scope, glossary.
- **`playbooks[]`** — 6 ordered sequences (one per theme) whose `steps[]`
  reference **existing capability ids only**, each with a `why`.

**Readiness is derived, never stored.** `lib/capabilities.ts` maps a cell's
`dependencies[]` onto requirement classes to produce one of four tiers:
`app` (10 capabilities — nothing required from the airport), `beacons` (49),
`feed` (10), `beacons+feed` (14). Because both the API and the explorer call the
same `readinessFor()`, they cannot disagree.

**API contract** (`app/api/search/route.ts`) — keep stable unless deliberately
extending it.

*Request* (conversational; the legacy single-turn `{ "query": "..." }` still works):

```json
{
  "messages": [ { "role": "user" | "assistant", "content": "..." } ],
  "conversationId": "<optional random per-thread id, for the question log>"
}
```

`conversationId` is optional and display-agnostic — the browser mints one per
chat thread so the question log can group follow-ups. It identifies the
*conversation*, never the visitor, and is sanitised server-side.

*Response:*

```json
{
  "kind": "capability" | "explainer" | "playbook" | "inventory" | "none",
  "can_answer": boolean,
  "matched_id": string | null,
  "matched_capability": "<row> × <column>" | null,
  "output_form": string,
  "data_needed": string[],
  "why_it_matters": string,
  "related": [ { "id": string, "name": "<row> × <column>" } ],
  "readiness": { "tier", "label", "ask", "dayOne", "needs": string[] } | null,
  "explainer": { "id", "title", "summary", "body" } | null,
  "playbook": { "id", "title", "question", "steps": [ { "id", "name", "why", "readiness" } ] } | null,
  "inventory": { "sources", "unlocked", "beforeBeacons", "total", "highlights", "nextUnlock" } | null
}
```

The response is a **superset** of the original shape — every field the old client
read still exists and still means the same thing. Only one of `explainer`,
`playbook` and `inventory` is ever non-null.

> **The model replies via a forced `report_answer` tool call** (structured output
> / `tool_choice`), so the route never parses free-text JSON — this is what
> prevents the intermittent "Unterminated string in JSON" 500s. A text-parse
> fallback (`parseModelJson`) remains only for the unlikely case of no tool block.
>
> **The model only ever chooses; the server supplies the facts.** It returns a
> `kind`, an id, and one paragraph of framing (`why_it_matters`). Everything
> else — `output_form`, `data_needed`, `readiness`, `related`, explainer bodies,
> playbook steps — is resolved from `matrix.json` afterwards. So the same
> capability is described identically on every request, and a hallucinated id
> degrades to `can_answer: false` rather than inventing an answer. `related` for
> a capability is up to 3 same-theme siblings ranked by shared metric/source; for
> a **`none`** answer it is the 1–2 nearest capabilities the model nominated **by
> id** (`nearest_ids`), resolved server-side.
>
> **The model never writes a capability name.** It is instructed to refer to
> capabilities only by id, because a typed name can silently invert the two axes
> — "Zone Footfall" is a metric, not a data source — and so describe a capability
> that does not exist. Testing found exactly that in a `none` answer, which was
> the one path where nothing was server-resolved. A guard in the route
> (`unresolvableNames`) logs any name that still slips into `why_it_matters`; it
> deliberately does **not** rewrite the prose, because a half-edited sentence in
> front of an executive is worse than the original error.
>
> The capabilities list sent to the model carries only
> `id, row, column, what_it_is, decision_enabled` — `theme`, `dependencies` and
> `output_form` are withheld because the server derives everything they feed.

---

## 5. Content rules

- **Words only.** Each capability is described textually (what it measures / what
  you'd see / data needed / why it matters). **No sample charts.**
- **Worked examples are the one exception, and they must be labelled.** Every cell
  carries exactly two `examples` — short narrative scenarios that make the insight
  concrete. They contain *invented* figures ("70% of its footfall comes from three
  daily long-haul flights"), because a scenario without numbers doesn't land.
  Therefore, everywhere they are rendered they must:
  1. sit **behind a disclosure**, not open by default (they're ~800 characters a
     pair and would drown the value story), and
  2. carry the caveat *"Illustrative scenarios. The figures are made up… not
     measurements from your airport"* **inside** the disclosure, directly above
     them — so it is read in the same breath as the numbers.

  Both surfaces do this today: `WorkedExamples` in `app/page.tsx` and the
  `Examples` section of `DetailPanel` in `app/CapabilitiesExplorer.tsx`. An
  unlabelled figure in front of an airport executive is the single worst failure
  mode this tool has — it invites them to believe you measured their estate.
- **Never send `examples` to the model.** They are display-only. Including them
  would add ~66 KB to every prompt and tempt the model to paraphrase a fabricated
  figure into its own prose, where no caveat protects it.
- Tone: concrete and commercial, as if briefing an airport Head of Commercial.
  No hedging, no meta-commentary, no apologies.
- Use the "×" character between row and column in capability names.
- Never surface `difficulty` or `note`.

---

## 6. Design system

Adopt AirPal's brand (source of truth: `AirPal-v2/packages/ui/src/tokens.ts`).

| Token | Value | Use |
|-------|-------|-----|
| Brand blue (`BRAND_PRIMARY`) | `#344EAD` | primary fills, accents, links, active states (~7.4:1 on white) |
| Brand blue light (`BRAND_PRIMARY_LIGHT`) | `#829DFF` | lighter accent / dark surfaces |
| Ink (`NEUTRAL_INK`) | `#262626` | body text on white |
| Status green | `#34C759` | positive state — **use sparingly** |
| Status orange | `#FF9500` | caution — sparingly |
| Status red | `#FF3B30` | negative — sparingly |
| Background | `#FFFFFF` / `#FAFAFA` | page / surfaces |

- **Brand colour is BLUE `#344EAD`, not sage green.** AirPal officially unified on
  this blue (2026-06), replacing the old sage `#638068`. The current web app's
  **teal must be swapped for this blue.** Ignore any sage-green references in the
  older `airpal-mobile-ui` skill.
- Clean sans (system font stack is fine), generous whitespace, minimal chrome,
  strong typographic hierarchy (weight/contrast before size).
- **Light mode only** (no theme toggle — fewer controls).
- **Implementation:** keep **hand-rolled Tailwind** (as the current code does).
  Add a headless primitive (e.g. Radix) **only** where accessibility genuinely
  needs it — e.g. the dialog/overlay. **Do not** pull in a heavy component
  library.
- Accessibility: keyboard-navigable, focus-visible states, adequate contrast,
  `aria` labels on icon buttons, focus trap + Escape on overlays (the existing
  `CapabilitiesExplorer` is the reference pattern).

---

## 7. Architecture & codebase map

Stack: **Next.js (App Router) + TypeScript + Tailwind CSS**, official
`@anthropic-ai/sdk`, `@upstash/ratelimit` + `@upstash/redis`.

| Path | Role |
|------|------|
| `app/page.tsx` | Client chat UI. Renders four answer kinds — capability, explainer, playbook, inventory — plus the no-match card; mounts the explorer overlay. **(→ AI search component)** |
| `app/CapabilitiesExplorer.tsx` | Browse UI: value-area tiles → capability cards → detail, plus a "How it works" section listing the explainers. **(→ free-explore component)** |
| `app/api/search/route.ts` | The only server route. Injects the three catalogues into the system prompt, forces the `report_answer` tool call, resolves the choice against the data. Holds `MODEL`, limits, rate-limit setup. |
| `app/api/questions/route.ts` | Reads the question log back out. `GET`, JSON or CSV. **Fails closed:** no `QUESTIONS_ADMIN_KEY` → 503, wrong key → 401. Never unauthenticated. |
| `app/api/events/route.ts` | The interaction log. `POST` is **public** (the browser calls it) — rate limited 60/min/IP, and it writes nothing it hasn't resolved against `matrix.json`. `GET` is admin-only on the same key, JSON or CSV, and fails closed identically. |
| `app/admin/page.tsx` + `AdminConsole.tsx` | One key gate, two tabs: **Questions** and **Interactions**. Unlinked from the product, `noindex`, disallowed in `robots.txt`. Not a pitch surface: plain by intent. |
| `app/admin/QuestionLogViewer.tsx` | Questions tab — summary stats, unanswered / stretched filters, CSV. Assumes the key is already good; the gate lives in `AdminConsole`. |
| `app/admin/InteractionLogViewer.tsx` | Interactions tab — most-read capabilities, value areas, how people reached a capability, articles read, plus a raw feed that pins to one visit when a session chip is clicked. |
| `app/admin/ui.tsx` | Shared admin furniture (stat grid, rank bars, CSV builder). Keeps the two viewers from duplicating each other. |
| `lib/capabilities.ts` | **Shared read model.** Types, data exports, and every derivation — `readinessFor`, `relatedFor`, `plainDependencies`, `inventoryFor`. Imported by *both* the route and the explorer so they cannot disagree. |
| `lib/redis.ts` | The one Upstash client, shared by rate limiting and both logs. `null` when the env vars are absent — callers must handle that. |
| `lib/question-log.ts` | Records and reads every question asked. Server-only — nothing under `app/` may import it from a *client* component (the admin viewer takes a **type-only** import, which is erased at build). |
| `lib/events.ts` | Records and reads every capability, value area and article opened. Server-only, same rules as the question log. **Resolves every label itself** from `matrix.json` — see below. |
| `lib/track.ts` | The browser half of the interaction log: mints the `session` id, queues events, flushes on a timer and on the way out via `sendBeacon`. Client-only. |
| `lib/admin-auth.ts` | The timing-safe bearer-key check, shared by both admin reads so they cannot drift apart. |
| `public/robots.txt` | Keeps `/admin` and `/api/` out of search indexes. |
| `data/matrix.json` | Single source of truth. Ships to the browser — keep it prospect-safe. |
| `data/internal-notes.json` | Analyst-only `difficulty` / `note` + open questions. **Never import from `app/`.** |
| `scripts/check-data.js` | `npm run check:data` — validates ids resolve, dependencies are classified, and no internal metadata or placeholder has crept back into `matrix.json`. |
| `app/layout.tsx` | Root layout + metadata (page title). |

- The **Anthropic API key is server-side only** (read from
  `process.env.ANTHROPIC_API_KEY` inside the route) and is never sent to the
  browser or logged.
- **The interaction log applies the same rule to the browser that the search
  route applies to the model: the client only ever names an id, and the server
  supplies the label.** `POST /api/events` is public, so an event whose `target`
  does not resolve against `matrix.json` is **dropped, not stored** — nothing a
  crafted request types can reach the admin table. Capability names, value-area
  names and article titles in the log are always resolved server-side.
- **Both logs share a `session` id** — a random id minted per page load, held in
  memory only (never a cookie, never `localStorage`), so a refresh mints a new
  one. It joins what a visit browsed to what it then asked. Still **no IP and no
  visitor identifier**, which is the promise the privacy explainer makes; keep it
  that way.
- Model id lives in the `MODEL` constant: **`claude-sonnet-5`**. Change it only
  there.
- Queries over **500 words** are rejected with `400` (with an 8,000-character
  backstop, and a 30-message cap on conversation length).
- The route defensively strips markdown fences / stray prose before
  `JSON.parse` — keep that resilience if you touch parsing.

---

## 8. Commands

```bash
npm install        # install deps
npm run dev        # local dev at http://localhost:3000
npm run build      # production build
npm run start      # run the production build
npm run lint       # next lint  (NOTE: no ESLint config exists yet — this prompts
                   #  interactively and cannot run unattended. Use `npx tsc --noEmit`.)
npm run check:data # validate data/matrix.json invariants — run before deploying
```

## 9. Environment variables

| Var | Required | Notes |
|-----|----------|-------|
| `ANTHROPIC_API_KEY` | **yes** | server-side only |
| `UPSTASH_REDIS_REST_URL` | optional locally | rate limiting **and the question log**; if absent, both are skipped with a warning |
| `UPSTASH_REDIS_REST_TOKEN` | optional locally | — |
| `QUESTIONS_ADMIN_KEY` | **yes in production** | password for `/admin` and `GET /api/questions`. Without it questions are still recorded but nobody can read them |

Copy `.env.local.example` → `.env.local` and fill in.

## 10. Deployment

- **Host:** Vercel (best fit for Next.js; free tier is sufficient; auto-SSL).
  Railway is a fallback if needed.
- **Domain:** **`data-analytics.airpal.co.uk`** — a **subdomain** of the
  GoDaddy-registered `airpal.co.uk`. Add **one CNAME** record in GoDaddy pointing
  to Vercel. The apex `airpal.co.uk` is a **Framer** one-page site and must be
  left untouched — a subdomain is independent of it. (A `/data-analytics`
  *subpath* is **not** feasible: DNS routes whole domains, not paths, and Framer
  can't proxy a subpath to another app.)
- **Access:** **public** URL, **no auth**. Because the endpoint is public, keep
  the Upstash rate limiting enabled in production so the Anthropic bill can't be
  abused.

## 11. Working agreements

- **Evolve the existing code** — it's the accepted foundation, not a throwaway.
  Refine the search into the conversational AI component; expand the explorer
  into the outcome-themed database.
- Match the surrounding code's style, naming, and comment density.
- Keep TypeScript honest (no gratuitous `any`; the API response has a typed
  shape — keep it in sync between route and client).
- When you change the API response contract, update **both** the route and the
  client renderer in the same change.
- **Naming in flight:** repo folder is `airpal-search-engine-main` and the
  package is `airpal-data-explorer`, but the **product name is now "AirPal Data
  Analytics."** Update the user-facing name (layout `<title>`, header, metadata)
  toward that; internal identifiers can follow later.

## 12. Known roadmap (current → target)

Not yet built; the current code is the starting point:

1. ~~**Rebrand** teal → AirPal blue; rename to "AirPal Data Analytics"~~ ✅ done —
   brand tokens in `tailwind.config.ts`, blue used throughout, and the UI/metadata
   renamed. (Internal identifiers — repo folder, package name — can follow later.)
2. ~~**Author the outcome-theme taxonomy**~~ ✅ done — `theme` on every cell +
   `meta.outcome_themes` in `data/matrix.json` (see `docs/outcome-themes.md`).
3. ~~**Reorganise the explorer** into value-themed, progressively-disclosed
   cards~~ ✅ done — `app/CapabilitiesExplorer.tsx` (value-area tiles → capability
   cards → detail; desktop side panel, mobile drill).
4. ~~**Make the AI search conversational** + return one primary + a few
   related~~ ✅ done — `app/page.tsx` is now a chat thread; `related` (same-theme
   siblings) and the matched capability deep-link into the explorer detail.
5. ~~**Answer "how do you know that?", not just "what can you tell me?"**~~ ✅ done —
   the tool previously replied *"outside AirPal's current data model"* to every
   method question, which read as a product failure. Added: 8 **explainer**
   articles, 6 **playbooks**, a derived **readiness** tier on every capability, a
   **data-inventory** answer ("we hold till data — what does that unlock?"), and an
   authored `output_form` per cell so the described output stops changing between
   demos. Internal analyst metadata was also moved out of `matrix.json`, which was
   shipping it to the browser.
6. ~~**Track what gets asked**~~ ✅ done — every question is recorded to the
   Upstash instance that already backs rate limiting (`lib/question-log.ts`),
   readable at `/admin` behind `QUESTIONS_ADMIN_KEY`. The unanswered questions are
   the point: each is a gap in `matrix.json` or a capability worth building. No IP
   or visitor identifier is stored — see `docs/deploying.md` § The question log.
7. ~~**Track what gets explored**~~ ✅ done — the free-explore catalogue was the
   other half of the product and was completely unmeasured: it reads
   `matrix.json` client-side, so browsing produced no request and left no trace.
   `lib/track.ts` + `lib/events.ts` now record value areas opened, capabilities
   read, articles read, and **which surface sent the visitor there** — so the
   "2–3 quietly-listed related capabilities" bet in §3a can be checked against
   evidence rather than assumed. Readable in the **Interactions** tab at `/admin`.
   Deliberately *not* recorded: back-navigation, closing the dialog, and
   worked-example expansions — noise nobody would act on.
8. **Deploy** to Vercel on `data-analytics.airpal.co.uk`. ← next

### Facts AirPal still owes this tool

Tracked in `data/internal-notes.json` → `open_questions`. Until they are answered
the explainer articles simply omit the claim rather than asserting an unverified
one: beacon density and installed cost · positional accuracy in metres and whether
store-entry detection is achievable · expected share of passengers using the app ·
minimum cohort size for suppression · data retention period · **a source for the
"86% of airside dwell happens at the gate or in seating" claim** in
`AirPal-v2/docs/phase-3-gamification.md`, which is currently uncited.

## 13. Non-goals

- No real / live airport data, no operational dashboards, no user accounts.
- No inventing capabilities beyond `matrix.json`.
- No dense matrix grid as the primary browse view.
- No fabricated sample charts.
- No mobile-app work here — this is the **web** pitch tool. (The
  `airpal-mobile-ui`, `mobile-ui-foundations`, and `vercel-react-native-skills`
  skills in `.claude/skills/` target the separate React Native app and are **not
  relevant** to this repo.)

## 14. Available skills

Agent skills live in `.claude/skills/`, which is **git-ignored** — it's local
tooling, not part of the app, so it won't be present on a fresh clone. Copy it
across from a machine that has it if you want the same set. Most relevant to
this web repo: `vercel-react-best-practices`, `vercel-composition-patterns`,
`web-design-guidelines`, `emil-design-eng`, `typescript-magician`, `diagnose`,
`tdd`, `prototype`, `write-a-skill`.
