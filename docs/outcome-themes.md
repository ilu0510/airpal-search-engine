# Outcome Themes — proposed taxonomy (DRAFT for review)

The free-explore database groups capabilities by **outcome / value theme** — the
commercial *question* a capability answers — instead of the raw metric × source
matrix. This is the value-first navigation from `CLAUDE.md` §3b.

**Rules applied**
- Themes derived by mining each cell's `decision_enabled` (and `what_it_is`).
- **Each capability sits in exactly ONE primary theme** (no duplication).
- 6 themes, all framed as a commercial buyer's question.

**Status:** ✅ APPLIED (2026-07-20) — a `theme` field is now on every cell in
`data/matrix.json`, and the six themes are defined in `meta.outcome_themes`. The
flagged judgment calls in §8 stay easy to redirect (change one `theme` value).

All 83 capabilities are assigned. Counts: Flow & Wayfinding 19 · Engagement &
Gamification ROI 18 · Digital Commerce & Conversion 15 · Demand, Timing &
Planning 14 · Security's Commercial Impact 9 · Tenant & Lease Performance 8.

---

## 1. Tenant & Lease Performance  (8)
> *"How do I value my zones/stores, benchmark tenants fairly, and price leases on real productivity — not gross footfall?"*

Conversion efficiency, revenue productivity, dwell-adjusted lease pricing, MAG,
tenant benchmarking, and the full store funnel.

- Zone Footfall × Flight (FIDS)
- Zone Footfall × POS
- Zone Footfall × Active/Passive Engagement
- Zone Dwell Time × POS
- Dwell Heatmap × POS
- Store Entry/Capture Rate × Flight (FIDS)
- Store Entry/Capture Rate × Gate
- Store Entry/Capture Rate × POS

## 2. Passenger Flow & Wayfinding  (19)
> *"Where do passengers actually move, how do gates and routes expose or bypass my commercial zones, and does wayfinding get them there?"*

Walking patterns, gate→zone exposure, pathway split ratios, bypass corridors,
heatmap visuals, route compliance, and navigation quality.

- Zone Footfall × Gate
- Zone Footfall × Navigation Requests
- Zone Dwell Time × Gate
- Zone Dwell Time × Navigation Requests
- Traffic Heatmap × Flight (FIDS)
- Traffic Heatmap × Gate
- Traffic Heatmap × POS
- Traffic Heatmap × App Search Queries
- Traffic Heatmap × Navigation Requests
- Navigation Requests × Flight (FIDS)
- Navigation Requests × Gate
- Navigation Requests × Security
- Dwell Heatmap × Gate
- Dwell Heatmap × Navigation Requests
- Pathway Flow × Flight (FIDS)
- Pathway Flow × Gate
- Pathway Flow × POS
- Pathway Flow × App Search Queries
- Pathway Flow × Navigation Requests

## 3. Digital Commerce & Conversion  (15)
> *"Can the app drive real spend — search / browse / navigation → visit → purchase — and can I attribute it for the referral model?"*

App-signal-to-physical conversion, online-to-offline attribution, referral-
commission proof, and the revenue value of a search or a listing view.

- Zone Footfall × App Search Queries
- Zone Footfall × Commerce Interaction
- Zone Dwell Time × App Search Queries
- Zone Dwell Time × Commerce Interaction
- App Search Queries × POS
- Traffic Heatmap × Commerce Interaction
- Navigation Requests × POS
- Dwell Heatmap × Commerce Interaction
- Commerce Interactions × Flight (FIDS)
- Commerce Interactions × Gate
- Commerce Interactions × POS
- Pathway Flow × Commerce Interaction
- Store Entry/Capture Rate × App Search Queries
- Store Entry/Capture Rate × Navigation Requests
- Store Entry/Capture Rate × Commerce Interaction

## 4. Engagement & Gamification ROI  (18)
> *"Is engagement actually worth money, and how do I price sponsored challenges on demonstrated uplift?"*

Incremental footfall/spend from challenges, active vs passive audience value,
passive→active conversion, sponsored-challenge and daypart pricing, and AirPal's
core engagement ROI thesis.

- Zone Footfall × Challenge Completions
- Zone Dwell Time × Challenge Completions
- Zone Dwell Time × Active/Passive Engagement
- Challenge Completions × Flight (FIDS)
- Challenge Completions × Gate
- Challenge Completions × POS
- Traffic Heatmap × Challenge Completions
- Traffic Heatmap × Active/Passive Engagement
- Dwell Heatmap × Challenge Completions
- Dwell Heatmap × Active/Passive Engagement
- Pathway Flow × Challenge Completions
- Pathway Flow × Active/Passive Engagement
- Active/Passive Engagement × Flight (FIDS)
- Active/Passive Engagement × Gate
- Active/Passive Engagement × POS
- Active/Passive Engagement × Security
- Store Entry/Capture Rate × Challenge Completions
- Store Entry/Capture Rate × Active/Passive Engagement

## 5. Security's Commercial Impact  (9)
> *"How much is security queuing costing me in lost commercial activity?"*

The "security tax": queue length and processing time as a driver of downstream
footfall, dwell, engagement, and store capture — reframed as revenue protection.

- Zone Footfall × Security
- Zone Dwell Time × Security
- App Search Queries × Security
- Challenge Completions × Security
- Traffic Heatmap × Security
- Dwell Heatmap × Security
- Commerce Interactions × Security
- Pathway Flow × Security
- Store Entry/Capture Rate × Security

## 6. Demand, Timing & Planning  (14)
> *"When do passengers want things, what can't they find, and how do I time staffing/promotions and spot latent demand for new concessions?"*

Temporal demand curves, peak/off-peak scheduling, dayparting, promotional
calendars, and latent/unmet demand for missing categories.

- Zone Dwell Time × Flight (FIDS)
- App Search Queries × Flight (FIDS)
- App Search Queries × Gate
- Dwell Heatmap × Flight (FIDS)
- Dwell Heatmap × App Search Queries
- Peak/Off-Peak × Flight (FIDS)
- Peak/Off-Peak × Gate
- Peak/Off-Peak × POS
- Peak/Off-Peak × Security
- Peak/Off-Peak × App Search Queries
- Peak/Off-Peak × Challenge Completions
- Peak/Off-Peak × Navigation Requests
- Peak/Off-Peak × Commerce Interaction
- Peak/Off-Peak × Active/Passive Engagement

---

## 7. Data-model change (applied)

Added to `data/matrix.json`: a `theme` field on every cell, plus theme
definitions in `meta`:

```jsonc
// in meta:
"outcome_themes": [
  { "id": "tenant_lease",        "name": "Tenant & Lease Performance",     "question": "…" },
  { "id": "flow_wayfinding",     "name": "Passenger Flow & Wayfinding",    "question": "…" },
  { "id": "digital_commerce",    "name": "Digital Commerce & Conversion",  "question": "…" },
  { "id": "engagement_roi",      "name": "Engagement & Gamification ROI",  "question": "…" },
  { "id": "security_impact",     "name": "Security's Commercial Impact",   "question": "…" },
  { "id": "demand_timing",       "name": "Demand, Timing & Planning",      "question": "…" }
]

// on each cell:
"theme": "tenant_lease"
```

`matrix.json` stays the single source of truth; both the database UI and the AI's
"related capabilities" (same-theme siblings) read `theme` from here.

## 8. Judgment calls — please redirect any you disagree with

These sat between two themes. Primary shown → alternative in (parens):

- **Zone Footfall × Active/Passive Engagement** → *Tenant* (Engagement ROI). Its stated decision is lease-pricing correction, so it filed under Tenant despite the active/passive signal.
- **Active/Passive Engagement × Security** → *Engagement ROI* (Security). It's the "stress suppresses engagement" core thesis, not a revenue-loss number.
- **Navigation Requests × Security** → *Flow & Wayfinding* (Security). Security-triggered, but about wayfinding reliance under stress.
- **Peak/Off-Peak × Security** → *Demand/Timing* (Security). Kept the whole Peak row together; the action is scheduling promotions around security windows.
- **Peak/Off-Peak × Challenge Completions** → *Demand/Timing* (Engagement ROI). Same Peak-row coherence; daypart sponsorship pricing is the engagement-flavored alt.
- **App Search Queries × Flight / × Gate** → *Demand/Timing* (Digital Commerce). Treated as segment/latent-demand discovery rather than conversion.
- **Store Entry/Capture Rate × Navigation Requests** → *Digital Commerce* (Flow & Wayfinding). Filed as a navigation→entry conversion, alongside the other nav→spend cells.
- **Traffic Heatmap × POS** → *Flow & Wayfinding* (Tenant). It's fundamentally a flow visual with a spend overlay.
