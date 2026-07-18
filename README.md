# AirPal Data Explorer

A Claude-style AI search engine over a **fixed** knowledge base of airport-data
capabilities. Ask a question in plain language; the app matches it against the
AirPal capability matrix ([`data/matrix.json`](data/matrix.json)) and tells you
whether AirPal can answer it, what the output would look like, what data would
be needed, and why it matters commercially.

The knowledge base is the single source of truth. The model answers **only**
from it and never invents capabilities.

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

The route responds with JSON of this exact shape:

```json
{
  "can_answer": true,
  "matched_capability": "Zone Dwell Time × POS",
  "output_form": "Statistics — revenue per minute of dwell for each commercial zone.",
  "data_needed": ["Point-of-sale data from concessionaires", "Base zone dwell-time tracking"],
  "why_it_matters": "Lets the Head of Commercial price leases on conversion efficiency rather than gross sales…"
}
```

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
