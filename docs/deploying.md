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
| `UPSTASH_REDIS_REST_URL` | optional locally | Without it, rate limiting is skipped and the server logs a warning. Fine for local dev |
| `UPSTASH_REDIS_REST_TOKEN` | optional locally | — |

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

If `UPSTASH_REDIS_REST_URL` / `_TOKEN` are missing in production, the route logs a
warning and **serves traffic with no limit at all** — it fails open, not closed.
So if you ever recreate the Vercel project or rotate the Upstash database, verify
the limiter is actually live rather than assuming:

```bash
curl -H "Authorization: Bearer $UPSTASH_REDIS_REST_TOKEN" \
  "$UPSTASH_REDIS_REST_URL/keys/airpal-data-explorer*"
```

A non-empty result means requests are being counted.

## Model

The Claude model id is the `MODEL` constant in `app/api/search/route.ts` —
currently `claude-sonnet-5`. Change it **only there**.
