# Making changes & deploying

Practical guide for anyone other than the person who set this up. Read
[`CLAUDE.md`](../CLAUDE.md) first for *what* the product is and the content
rules — this file is only about *how to change it and get it live*.

## Where things live

| Thing | Where |
|---|---|
| Live site | <https://data-analytics.airpal.co.uk> |
| Vercel fallback URL | <https://airpal-data-analytics.vercel.app> |
| Repo | `ilu0510/airpal-search-engine` |
| **Working branch** | **`v2`** — this is the real code |
| `main` | the original scaffold, superseded. Don't build on it |
| Vercel project | `airpal-data-analytics`, currently under Ming's personal Vercel account |
| Rate-limit store | an Upstash Redis database (free tier) |

> **Start from `v2`, not `main`.** `main` is the first commit from before the
> build-out and is missing roughly 6,800 lines of the app.

## Running it locally

```bash
git clone https://github.com/ilu0510/airpal-search-engine.git
cd airpal-search-engine
git checkout v2
npm install
cp .env.local.example .env.local   # then fill it in — see below
npm run dev                        # http://localhost:3000
```

### Environment variables

`.env.local` is git-ignored and must never be committed.

| Var | Needed? | Notes |
|---|---|---|
| `ANTHROPIC_API_KEY` | **yes** | Server-side only. Ask Ming — don't create a second one, it splits the billing |
| `UPSTASH_REDIS_REST_URL` | optional locally | Without it, rate limiting **and the question log** are skipped and the server logs a warning. Fine for local dev |
| `UPSTASH_REDIS_REST_TOKEN` | optional locally | — |
| `QUESTIONS_ADMIN_KEY` | **yes in production** | Password for `/admin` and `GET /api/questions`. Without it the log still records, but **nobody can read it** (the route fails closed with 503). Generate with `node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"` |

**Watch out on Windows:** if you write `.env.local` with PowerShell's
`Add-Content -Encoding utf8` or `Out-File`, it prepends a UTF-8 BOM that becomes
part of the *value*. The key then fails auth with no useful error. Use an editor,
or `[System.IO.File]::WriteAllText` with `UTF8Encoding($false)`.

## Before you push — run the checks

```bash
npx tsc --noEmit    # typecheck
npm run check:data  # validates data/matrix.json invariants
npm run check:copy  # validates the capability copy
```

`npm run lint` is **broken** — there's no ESLint config, so `next lint` prompts
interactively and hangs. Use `npx tsc --noEmit` instead. (Noted in `CLAUDE.md` §8.)

`npm run check:data` is the important one. It fails the build if internal
analyst metadata leaks back into `matrix.json` — see below.

## The three rules most likely to bite you

1. **`data/matrix.json` ships to the browser.** It's imported by a *client*
   component, so everything in it is readable in devtools on a public, no-auth
   site. The `difficulty` and `note` fields were moved out to
   `data/internal-notes.json` for exactly this reason — a `note` can say things
   like "largely redundant with X", which must never reach a prospect.
   **Nothing under `app/` may import `internal-notes.json`.** `check:data`
   enforces both halves of this.

2. **The AI answers only from `matrix.json`.** The model returns a `kind`, an id
   and one paragraph of framing; the server resolves every other field from the
   data. If you want the AI to be able to say something new, **add it to the
   data** — don't try to prompt the model into it. A hallucinated id degrades to
   `can_answer: false` by design.

3. **Worked examples contain invented numbers.** They must stay behind a
   disclosure with the "illustrative scenarios" caveat *inside* it. An unlabelled
   figure in front of an airport executive is the worst failure mode this tool
   has — it invites them to believe you measured their estate.

## Deploying

### Right now: manual

Git auto-deploy **is not connected yet** (see below). Pushing to `v2` updates the
repo but does **not** update the live site. Someone with the Vercel project linked
has to run:

```bash
vercel --prod
```

At the moment that's Ming.

### To enable auto-deploy (one-time, needs Ilesh)

The Vercel GitHub App has to be installed on the **repo owner's** account, and
GitHub only lets a repo admin authorise that. Since the repo is under `ilu0510`,
Ming can't do it — the CLI fails with *"Failed to connect … make sure you have
access to the repository."*

**Ilesh:**

1. Go to <https://github.com/apps/vercel>
2. **Install** (or **Configure**, if already installed)
3. Grant it access to **`airpal-search-engine`** — "only select repositories" is
   fine and preferable to "all repositories"

Then Ming runs:

```bash
vercel git connect https://github.com/ilu0510/airpal-search-engine.git
```

and sets **Settings → Git → Production Branch** to **`v2`** in the Vercel
dashboard.

> Setting the production branch matters. Until it's changed, Vercel treats `main`
> as production — and `main` is the old scaffold. That's what would land on the
> live domain.

After that, pushing to `v2` deploys automatically, and any other branch gets a
preview URL.

## DNS — read before touching anything

`data-analytics.airpal.co.uk` is an **A record → `76.76.21.21`** in GoDaddy.
`vercel.json` pins the framework preset to Next.js so the build produces the
right output; without it Vercel looks for a static `public/` directory and fails.

**⚠️ Never switch the nameservers to Vercel.** The Vercel dashboard will suggest
pointing `airpal.co.uk` at `ns1/ns2.vercel-dns.com`, and it shows a red ✗ next to
the current GoDaddy nameservers (`ns67/ns68.domaincontrol.com`).

**Ignore that warning.** The apex `airpal.co.uk` is a separate **Framer** site.
Moving the nameservers would take the whole marketing site down. The single
subdomain A record is all that's needed, and it does not require matching
nameservers.

## Rate limiting

`/api/search` is public with no auth, and every request is a **paid Claude call**.
Upstash enforces **10 requests / minute / IP** (`app/api/search/route.ts`).

**The limiter fails open in both directions.** If `UPSTASH_REDIS_REST_URL` /
`_TOKEN` are missing, the route logs a warning and serves traffic with no limit at
all. If they are *set but Upstash is unreachable*, the limiter call is caught and
the request is answered anyway — logged as
`[api/search] Rate limiter unavailable — serving WITHOUT a limit`.

That second case is a deliberate trade: this is a pre-sales asset, and a tool that
answers nothing in front of an airport executive costs more than an unmetered
window. (Before this was added, an unreachable Upstash returned **500 on every
question** — the whole tool went down with it.) The cost is real though: during an
outage the endpoint is unprotected, and every request is a paid Claude call. If
that warning appears in the Vercel logs, treat it as urgent.

The Redis client is capped at **one retry** (`lib/redis.ts`) so an outage fails in
~0.2s instead of the SDK's default ~4.4s of backoff — otherwise "fails open" would
still feel like a hang.

So if you ever recreate the Vercel project or rotate the Upstash database, verify
the limiter is actually live rather than assuming:

```bash
curl -H "Authorization: Bearer $UPSTASH_REDIS_REST_TOKEN" \
  "$UPSTASH_REDIS_REST_URL/keys/airpal-data-explorer*"
```

A non-empty result means requests are being counted.

## The question log

Every question asked of `/api/search` is recorded — the question as typed, which
catalogue answered it, and which entry matched. It lives in the **same Upstash
database** as the rate limiter (key `airpal:questions`, newest first, capped at
5,000 entries), so there is no extra service to run or pay for.

Read it at **`/admin`** and enter `QUESTIONS_ADMIN_KEY`. The page is unlinked from
the product, `noindex`, and disallowed in `robots.txt`. Or go straight at the API:

```bash
curl -H "Authorization: Bearer $QUESTIONS_ADMIN_KEY" \
  "https://data-analytics.airpal.co.uk/api/questions?limit=1000"

# or a spreadsheet
curl -o questions.csv \
  "https://data-analytics.airpal.co.uk/api/questions?format=csv&key=$QUESTIONS_ADMIN_KEY"
```

**The number that matters is "Unanswered."** Every question the tool couldn't
match is either a gap in `data/matrix.json` or a capability worth building —
that's the point of collecting this. Read them before each pitch review.

Writing to the log happens *after* the response is sent (`after()` in the route)
and swallows its own errors, so it can never slow down or break an answer. If
Upstash is unset, logging is silently skipped — the same fail-open behaviour as
rate limiting.

**Privacy:** no IP address and no visitor identifier is stored. `conversation` is
a random id the browser mints per thread purely to group follow-ups, and
`session` is the same idea per page load, shared with the interaction log below.
Neither means anything outside the logs. Keep it that way — this tool is pitched
to airports on a privacy story.

## The interaction log

The question log covers the AI search. This one covers the **other half of the
product**: the free-explore catalogue. That half used to be invisible — it reads
`data/matrix.json` in a client component, so browsing made no network request and
left no trace, not even in Vercel's access logs.

What is recorded: the catalogue being opened, a value area opened, a capability
read, an article read — and **which surface sent them there** (browsing, the AI
answer's primary match, a related pill, a playbook step, a data-inventory
highlight). What is deliberately *not* recorded: back-navigation, closing the
dialog, and worked-example expansions.

Same Upstash database (key `airpal:events`, newest first, capped at 20,000
entries), same admin key. Read it in the **Interactions** tab at `/admin`, or:

```bash
curl -H "Authorization: Bearer $QUESTIONS_ADMIN_KEY" \
  "https://data-analytics.airpal.co.uk/api/events?limit=2000"

# or a spreadsheet
curl -o interactions.csv \
  "https://data-analytics.airpal.co.uk/api/events?format=csv&key=$QUESTIONS_ADMIN_KEY"
```

**The numbers that matter** are which value areas people open — that is a
prospect self-identifying their problem, unprompted — and the "how they got to a
capability" panel, which is the only evidence for whether the related-pill pivot
in `CLAUDE.md` §3a actually happens.

Three things to know before you touch it:

1. **`POST /api/events` is public.** It has to be — the browser calls it. So it
   is rate limited (60/min/IP, vs 10 for `/api/search`) and, more importantly,
   **the client only ever sends an id; the server resolves the label.** An event
   whose target isn't in `matrix.json` is dropped rather than stored. Don't
   "simplify" this by letting the client post a display name.
2. **Events are batched**, flushed every 4 seconds and on the way out via
   `sendBeacon`. That is not premature optimisation: the free tier's command
   budget is shared with the rate limiter and the question log, and one write per
   click would put all three at risk. One flush is two Redis commands however
   many events it carries.
3. **`session` joins the two logs.** Click a session chip in the raw feed to pin
   it to one visit, then look for the same id in the question log. It is minted
   per page load and held in memory only — never a cookie, never `localStorage`,
   so nothing is stored on the visitor's device and a refresh starts a new one.
   That is what keeps this clear of cookie-consent obligations; if you ever
   persist it, that stops being true.

## Model

The Claude model id is the `MODEL` constant in `app/api/search/route.ts` —
currently `claude-sonnet-5`. Change it **only there**.
