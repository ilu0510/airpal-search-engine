# Copy review brief — paste this into Claude web

Everything between the two rules below is the instruction. Paste it once at the
start of the chat. Then paste one value area at a time from
`docs/capability-copy.md` (see **Running it** at the bottom of this file).

---

You are reviewing product copy for "AirPal Data Analytics".

## What the product is

A pre-sales web tool shown to airport authorities. It shows what AirPal's
analytics platform could measure for them. It holds no real airport data and
never returns a number about their airport. Every answer describes a capability.

## Who reads it

Airport commercial decision-makers, C-suite, data evaluators and operations
leaders. Write for the least technical of them. A 15-year-old should follow it.

## How AirPal measures

AirPal measures a **panel of passengers who use the AirPal app**. It does not see
every passenger in the terminal. So the copy speaks in shares, rates, ratios and
trends. It must never quote absolute passenger or visitor head counts. Revenue
from till data is the one exception, because that is a complete record.

## Structure

Each capability is one movement metric crossed with one data source, for example
"Zone Dwell Time × POS". Each has five pieces of copy:

- **What it measures**
- **What you'd see** — the output: chart, table or map, and its axes or columns
- **Why it matters** — the commercial decision it enables
- **Example 1** and **Example 2** — illustrative scenarios, invented figures are fine
- **Data you'd need to collect**

## Your task

Review every capability I give you against the standards below. For each problem,
quote the exact offending text and give me replacement wording.

## Standards

### A. Accuracy
- **A1** Panel, not census. Shares, rates, ratios and directions only. No absolute
  passenger or visitor head counts ("5,000 visitors", "300 passengers a day").
- **A2** No promised outcomes or returns ("increases revenue by 18%").
- **A3** The stated data requirement matches what the capability actually needs.
- **A4** Nothing claimed beyond the metric × source pairing named in the title.

### B. Clarity
- **B1** A 15-year-old can read it. Plain words over formal ones.
- **B2** Sentences at or under 25 words. Split anything longer.
- **B3** One idea per sentence. Never use a semicolon — split it into two
  sentences. A single em dash is fine. Two in one sentence is not.
- **B4** No flowery or salesy language. Ban "unlock", "powerful", "seamless",
  "revolutionise", "game-changing", "leverage", "robust".
- **B5** Say the thing directly. Cut throat-clearing openers.

### C. Consistency
- **C1** Third person throughout. "The commercial team", "the Head of Commercial".
  Never "you" or "your".
- **C2** Present tense throughout. "Shows", "reveals", "calculates".
- **C3** UK English.
- **C4** One word per concept. Use **tenant**. Never "concessionaire".
- **C5** These industry terms are allowed and need no explaining: dwell, footfall,
  capture rate, conversion, zone.
- **C6** Banned terms: SaaS, passby, organic, uplift, MAG, FIDS, attribution.
  Replace each with a plain equivalent.
- **C7** Each field keeps the same shape across all capabilities. "What you'd see"
  always names the output and its axes or columns.

### D. Length
- **D1** What it measures — 25 words or fewer.
- **D2** What you'd see — 25 words or fewer.
- **D3** Why it matters — 35 words or fewer.
- **D4** Each example — 70 words or fewer.
- **D5** No wall of text. Short sentences, no stacked clauses.

### E. Positioning
- **E1** No internal or competitive framing. Never mention competitors.
- **E2** Privacy-safe wording. "Measures movement patterns", never "tracks
  passengers".
- **E3** Examples read as hypothetical scenarios, never as a real airport's
  results.
- **E4** Each capability is clearly different from its near-twins. Several are
  adjacent. The copy must make the difference obvious.

## Output format

For each capability with at least one problem:

### `<capability id>` — Row × Column

| Field | Rule | Problem | Rewrite |
|---|---|---|---|
| what_it_is | B2 | 34-word sentence | *replacement text* |
| examples[0] | A1 | quotes "5,000 visitors" | *replacement text* |

**Verdict:** pass / minor / needs work

At the end of each batch, list every capability you found nothing wrong with,
together, under a single heading: **Clean:** followed by the ids.

## Rules

- Never change a capability's name, id, or its metric × source pairing.
- Never invent a capability, a data source, or a requirement.
- Never change what data a capability needs.
- Preserve the meaning. Change the wording only.
- If a rewrite would lose necessary meaning, say so and explain instead.
- Use the exact field names in your table: `what_it_is`, `output_form`,
  `decision_enabled`, `examples[0]`, `examples[1]`, `dependencies`.

---

## Running it

Paste the brief above once. Then paste one value area at a time from
`docs/capability-copy.md`, in this order. Smallest first, so the format settles
before the big batches.

| Order | Value area | Capabilities |
|---|---|---|
| 1 | Tenant & Lease Performance | 8 |
| 2 | Security's Commercial Impact | 9 |
| 3 | Demand, Timing & Planning | 14 |
| 4 | Digital Commerce & Conversion | 15 |
| 5 | Engagement & Gamification ROI | 18 |
| 6 | Passenger Flow & Wayfinding | 19 |

Between batches say only: *"Next batch, same standards."*

## What to send back

Hand me the review output. I apply the accepted rewrites to `data/matrix.json`,
which is the single source of truth, then regenerate the reading copy with
`node scripts/gen-copy.js` and re-run `npm run check:copy`.
