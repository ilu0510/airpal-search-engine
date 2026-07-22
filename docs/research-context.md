# Research context — paste this into Claude web

Background for any research task about AirPal Data Analytics. Paste everything
between the two rules as the first message, then ask the research question
underneath it.

It is written to be self-contained: the reader has no access to this repo.

---

# Context: AirPal Data Analytics

## What AirPal is

AirPal is a passenger app for airports, plus the analytics platform behind it.
Passengers use it to find their way around a terminal — gate, walk time, spare
time, shops, food. The airport gets analytics on how passengers actually move and
behave inside the terminal.

The commercial premise: airports make a large share of their money from
non-aeronautical revenue — retail, food and beverage, car parking, advertising —
and they lease commercial units to tenants. Today most airports price and manage
those units on gross footfall and gross sales. AirPal's argument is that they
should price them on evidence of what passengers actually do: where they walk,
where they linger, which shops they pass without entering, and what they were
looking for and could not find.

The market is UK-first. Use **UK English** throughout.

## What the tool is

"AirPal Data Analytics" is a **pre-sales web tool** shown to airport authorities.
It is a pitch asset, not an operational product.

Its job: give an airport a clear, high-level overview of what AirPal's analytics
could tell them, so they buy in. Capabilities are **aspirational** — they describe
what AirPal could deliver, including data that would need to be collected first.

It has two parts, both live:

1. **AI search** — the visitor asks a question in plain language and gets one
   concrete capability back, plus two or three related ones. Conversational, but
   every exchange resolves to something specific.
2. **Free-explore catalogue** — the visitor browses the whole catalogue
   themselves, grouped by commercial outcome, with no AI involved.

### What it is NOT

- It holds **no real airport data** and shows **no live or historical numbers**
  about any airport. It never returns a measurement.
- It is **not an operational dashboard** and has no accounts or logins.
- It contains **no sample charts or mocked figures**. Capabilities are described
  in words. The one exception is a pair of short worked scenarios per capability,
  which carry invented numbers and are always labelled as illustrative.
- The AI answers **only** from a fixed catalogue. It cannot invent a capability.

## Who reads it

Four audiences, all being pitched to:

- Commercial decision-makers — Head of Commercial, Chief Commercial Officer
- Airport C-suite
- Technical / data evaluators
- Operations leaders

Write for the least technical of them. The default view is the plain commercial
story; technical mechanics are revealed only on demand.

## How AirPal measures — this constrains every claim

- Passengers are located by **Bluetooth beacons** mounted in the terminal, matched
  against a mapped floor plan, assisted by the phone's own motion sensors.
  **No cameras.** Accuracy is **zone-level** by design, not metre-level.
- AirPal measures a **panel of passengers who use the AirPal app** — not every
  passenger in the terminal. So everything is expressed as **shares, rates, ratios
  and trends**. Never absolute passenger head counts.
  - The one exception: revenue from till data, which is a complete record.
- Reporting is aggregate. No personal data, no accounts, consented app users only.
- AirPal brings the app, the beacons, the install, the floor plan and flight data.
  The airport grants site access. For some capabilities the airport or its tenants
  must supply data they already hold.

## The catalogue

**83 capabilities.** Each one is a **movement metric × data source** pairing —
for example "Zone Dwell Time × POS".

**Movement metrics (12):** Zone Footfall · Zone Dwell Time · Traffic Heatmap ·
Dwell Heatmap · Pathway Flow · Peak/Off-Peak · Store Entry/Capture Rate ·
Active/Passive Engagement · App Search Queries · Challenge Completions ·
Navigation Requests · Commerce Interactions

**Data sources (9):**
- Airport feeds: Flight (FIDS) · Gate · POS (tills) · Security
- AirPal's own app signals: App Search Queries · Challenge Completions ·
  Navigation Requests · Commerce Interaction · Active/Passive Engagement

Not every metric × source combination exists.

### Grouped by commercial outcome

The catalogue is organised by the question a buyer is trying to answer, not by
the matrix mechanics:

| Value area | Capabilities | The question it answers |
|---|---|---|
| Passenger Flow & Wayfinding | 19 | Where do passengers actually walk, and which gate allocations route them past commercial zones or bypass them? |
| Engagement & Gamification ROI | 18 | Is app engagement actually worth money, and what can be charged a sponsor for it? |
| Digital Commerce & Conversion | 15 | Can the app turn browsing into visits and purchases, and can the revenue be attributed? |
| Demand, Timing & Planning | 14 | When do passengers want things, what can't they find, and where is the gap in the tenant mix? |
| Security's Commercial Impact | 9 | How much is security queuing costing in lost commercial activity? |
| Tenant & Lease Performance | 8 | How should units be valued and lease terms set on evidence rather than gross footfall? |

### What each capability has to do to switch on ("readiness")

| Tier | Count | What the airport must do |
|---|---|---|
| Available on day one | 10 | Nothing. Runs on AirPal's own app signals and flight data |
| Needs a beacon install | 49 | Grant site access and mounting permission |
| Needs a data feed | 10 | The airport or its tenants supply till data or security throughput figures |
| Needs both | 14 | Both of the above |

Beacons are supplied, installed and maintained by AirPal within the subscription.
The **data feed is the one input AirPal cannot bring itself.**

### Supporting content

- **8 "how it works" articles** covering: how passengers are located · what is and
  isn't measured · privacy and data protection · what the airport supplies versus
  what AirPal brings · how a number is actually produced · accuracy and its limits
  · what is available on day one · a plain-language glossary.
- **6 playbooks** — ordered sequences of capabilities that answer a broad
  commercial goal one capability alone could not.

## Vocabulary

Industry terms used without explanation: **dwell** (how long a passenger stays in
an area), **footfall**, **capture rate** (of those who walked past a shop, the
share who went in), **passby**, **conversion**, **zone**, **revenue per minute of
dwell**, **MAG** (Minimum Annual Guarantee — the floor a tenant commits to paying
regardless of turnover), **FIDS** (Flight Information Display System), **AODB**
(Airport Operational Database), **POS** (point of sale).

House style: say **tenant**, not "concessionaire".

## Facts AirPal has not yet verified

These are open. Where an answer is missing, the tool omits the claim rather than
asserting an unverified one. Any of them is a legitimate research target:

1. Typical number of Bluetooth beacons needed per terminal, and rough installed
   cost.
2. Realistic positional accuracy in metres at standard beacon density — and
   whether reliable **store-entry detection** is achievable at all.
3. Expected share of passengers who would actually use an airport's app at a live
   airport.
4. Minimum cohort size below which a figure should be suppressed for privacy.
5. Appropriate data retention period.
6. A source for the claim that "86% of airside dwell happens at the gate or in
   seating", which is currently uncited.

## Rules for anything you write back

- **Cite sources.** Named operator, airport, regulator, trade body or study, with
  a date. If a figure is an estimate or an extrapolation, say so explicitly.
- **Distinguish what is documented from what is inferred.** This material is put
  in front of airport executives; an unsourced number is worse than no number.
- **Never invent a capability.** The catalogue above is fixed.
- **Respect the panel constraint.** Do not propose claims that would require
  counting every passenger in a terminal.
- **UK English**, third person ("the commercial team", "the Head of Commercial"),
  present tense. No sales language — avoid "unlock", "powerful", "seamless",
  "leverage", "robust", "game-changing".
- Plain words. A 15-year-old should be able to follow it.

---

## Notes for whoever is running this

- Paste the block above once, then ask the research question. Add anything
  specific to that question — the brief deliberately stays general.
- If the research is meant to produce **copy that will land in
  `data/matrix.json`**, also paste `docs/copy-review-brief.md`. That file carries
  the full copy standards (word caps, banned terms, sentence length) and the
  output format. This file is context only.
- If the answer settles one of the open questions above, record it in
  `data/internal-notes.json` → `open_questions`, and update the relevant explainer
  in `data/matrix.json`.
