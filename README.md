# AirPal Data Analytics

A Claude-style AI search engine over a **fixed** knowledge base of airport-data
capabilities. Ask a question in plain language and the app answers from
[`data/matrix.json`](data/matrix.json) in one of four ways:

| You ask | You get |
|---|---|
| "What can you tell me about tenant performance?" | the closest **capability** — what it measures, what you'd see, the data needed, what it takes to switch on, and a few related capabilities |
| "How do you actually track where passengers walk?" | an **explainer** — an authored article on how the platform works |
| "Where would I start to raise retail revenue?" | a **playbook** — several capabilities in sequence, because one wouldn't answer it |
| "We only have till data — what could you tell us?" | an **inventory** — how much of the catalogue your own data reaches, and the single biggest addition |

You can also browse the whole catalogue yourself, grouped by commercial outcome,
via "Explore all capabilities".

The knowledge base is the single source of truth. **The model only ever chooses;
the server supplies the facts.** It returns a kind, an id and one paragraph of
framing — every other field is resolved from the data afterwards, so nothing can
be invented and the same capability reads identically every time.

Every capability also carries a derived **readiness** tier — what the airport has
to do before it runs: nothing at all (10 of the 83), host a beacon install (49),
supply a data feed (10), or both (14).

## Stack

- **Next.js (App Router)** + **TypeScript** + **Tailwind CSS**
- One server-side API route (`app/api/search/route.ts`) — the Anthropic API key
  never reaches the browser.
- Official [`@anthropic-ai/sdk`](https://www.npmjs.com/package/@anthropic-ai/sdk).
- IP rate limiting via `@upstash/ratelimit` + `@upstash/redis` (10 req/min/IP).

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.local.example .env.local
#   then edit .env.local and set ANTHROPIC_API_KEY (required).
#   UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN are optional locally —
#   if absent, rate limiting is skipped (a warning is logged).
```

## Run locally

```bash
npm run dev
```

Open <http://localhost:3000> and ask, for example:
_"How much does each store convert the people who walk past it?"_

## Test the API route with curl

```bash
# A question the matrix can answer
curl -s http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -d '{"query":"What is the revenue per minute of dwell in each retail zone?"}'

# A question outside the data model
curl -s http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -d '{"query":"What is the weather forecast at the destination airport?"}'

# Over the 500-character limit -> 400
curl -s http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -d "{\"query\":\"$(printf 'a%.0s' {1..501})\"}"
```

For multi-turn conversations, POST `{"messages":[{"role":"user"|"assistant","content":"…"}]}`
instead of `{"query":"…"}` (the single-turn form above still works).

The route responds with JSON of this shape (a capability answer shown; the
`explainer`, `playbook` and `inventory` keys carry the other kinds, and only one
is ever non-null):

```json
{
  "kind": "capability",
  "can_answer": true,
  "matched_id": "dwell_pos",
  "matched_capability": "Zone Dwell Time × POS",
  "output_form": "A ranked table of commercial zones showing revenue per minute of dwell, with median dwell and revenue alongside.",
  "data_needed": [
    "Till data from your shops and food outlets. This needs each concessionaire's agreement…",
    "Knowing how long each app user stays in a zone."
  ],
  "why_it_matters": "Lets you price leases on conversion efficiency rather than gross sales…",
  "readiness": {
    "tier": "beacons+feed",
    "label": "Needs beacons and a data feed",
    "ask": "Site access, plus data from you or your tenants",
    "dayOne": false
  },
  "related": [
    { "id": "footfall_pos", "name": "Zone Footfall × POS" },
    { "id": "dwell_heatmap_pos", "name": "Dwell Heatmap × POS" },
    { "id": "store_pos", "name": "Store Entry/Capture Rate × POS" }
  ],
  "explainer": null,
  "playbook": null,
  "inventory": null
}
```

`output_form`, `data_needed`, `readiness` and `related` are all derived
server-side from the matched capability, so they are always real and always
consistent — never invented or reworded by the model.

## Build for production

```bash
npm run build
npm run start
```

## Configuration notes

- The model id lives in the `MODEL` constant at the top of
  `app/api/search/route.ts` (default `claude-sonnet-5`).
- Queries over **500 characters** are rejected with a `400`.
- The API key is read from `process.env.ANTHROPIC_API_KEY` server-side only and
  is never logged.
