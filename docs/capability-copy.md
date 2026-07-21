# Capability copy — all 83, for review

Every word a user can read, in the order the detail panel shows it.

**How to use this:** mark up any wording you want changed and hand it back. I apply edits to
`data/matrix.json`, which is the single source of truth — this file is generated from it and is
never read by the app. Regenerate any time with `node scripts/gen-copy.js`.

| Heading in the app | Field in matrix.json |
|---|---|
| What it measures | `what_it_is` |
| What you’d see | `output_form` |
| Why it matters | `decision_enabled` |
| Examples | `examples[0]`, `examples[1]` |
| Data you’d need to collect | `dependencies[]` |

---

## Contents
- [Tenant & Lease Performance](#tenant-lease-performance) — 8
- [Passenger Flow & Wayfinding](#passenger-flow-wayfinding) — 19
- [Digital Commerce & Conversion](#digital-commerce-conversion) — 15
- [Engagement & Gamification ROI](#engagement-gamification-roi) — 18
- [Security's Commercial Impact](#securitys-commercial-impact) — 9
- [Demand, Timing & Planning](#demand-timing-planning) — 14

---

## Tenant & Lease Performance

_How do I value my zones and stores, benchmark tenants fairly, and price leases on real productivity rather than gross footfall?_

8 capabilities.

### Zone Footfall × Flight (FIDS)
`footfall_flight`

**What it measures**  
Breaks each zone's traffic down by which flights were departing during that time window, showing which flights contribute what proportion of each zone's traffic.

**What you’d see**  
A stacked bar chart — one bar per commercial zone, split by departing flight — showing each flight's share of that zone's traffic.

**Why it matters**  
The Head of Commercial assesses how dependent each zone's traffic is on specific flight types or routes. Zones reliant on one or two flights are commercially fragile — informs lease pricing, staffing to the flight mix, and contingency planning for schedule changes.

**Example 1**  
A retail zone near gates 20-30 shows 70% of its footfall comes from three daily long-haul flights to the Gulf. The commercial team realises this zone's entire revenue base depends on those routes. When the airline announces a schedule reduction from three to two flights, the team can model the footfall loss before it happens and renegotiate the concessionaire's MAG accordingly.

**Example 2**  
A zone that appears consistently busy actually draws traffic from completely different flight types at different times of day, i.e. morning traffic is 80% short-haul business, afternoon traffic is 90% long-haul leisure. The zone's tenant sells luxury goods that only the afternoon audience buys. The morning footfall is commercially meaningless for that tenant, but a flat footfall number would never reveal this.

**Data you’d need to collect**  
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.
- Knowing which zone each app user is in, so visits to an area can be measured.

### Zone Footfall × POS
`footfall_pos`

**What it measures**  
Calculates the conversion rate from zone exposure to spending (transactions / footfall), producing a capture rate and revenue-per-exposed-passenger metric for each commercial zone.

**What you’d see**  
A ranked table of commercial zones showing capture rate (transactions per hundred passers-by) and revenue per exposed passenger.

**Why it matters**  
Identifies underperforming tenants (high footfall, low conversion), sets lease pricing on demonstrated revenue productivity, and calculates realistic MAG levels for new concessions.

**Example 1**  
Zone A has 8,000 daily visitors and generates a known daily revenue figure. Zone B has 3,000 daily visitors but generates higher revenue per visitor. Zone B's location is more commercially productive despite lower traffic. The commercial team uses this to justify higher lease rates for Zone B locations and to investigate why Zone A's conversion is poor despite high footfall.

**Example 2**  
A zone shows strong revenue-per-visitor numbers overall, but when time-windowed, the morning produces nearly all the revenue while the afternoon produces almost none, despite similar footfall. The morning audience is long-haul leisure passengers who buy; the afternoon is short-haul commuters who don't. The overall conversion rate masks a severe afternoon underperformance that staffing and merchandising changes could address.

**Data you’d need to collect**  
- Till data from your shops and food outlets. This needs each concessionaire's agreement, and is usually the longest lead time in the programme.
- Knowing which zone each app user is in, so visits to an area can be measured.

### Zone Footfall × Active/Passive Engagement
`footfall_active_passive`

**What it measures**  
Splits zone presence into passengers actively engaging with the app versus passively present — the commercially available audience versus everyone in the zone (active audience ratio).

**What you’d see**  
A stacked bar per zone splitting presence into actively engaged and passively present, with the active-audience ratio called out.

**Why it matters**  
Reframes zone performance: a busy zone with a low active ratio may have less commercial opportunity than a quieter zone with a high active ratio. Corrects footfall-based lease pricing.

**Example 1**  
Zone A draws heavy traffic, but only a quarter of it is actively engaged. Zone B draws well under half that traffic, with two thirds actively engaged. Raw footfall says Zone A is far busier. The active audience share says both zones offer close to the same commercial opportunity. Lease pricing built on raw footfall overstates Zone A.

**Example 2**  
A zone beside a gate holdroom shows very high traffic but only 5% active engagement. The footfall looks excellent. In practice 95% of those visitors are sitting and waiting, doing nothing commercial. A tenant who leased the space on footfall alone finds the traffic is almost entirely passive. The active audience share would have shown this before the lease was signed.

**Data you’d need to collect**  
- A rule for telling an actively engaged passenger from one who simply has the app open.
- Knowing which zone each app user is in, so visits to an area can be measured.

### Zone Dwell Time × POS
`dwell_pos`

**What it measures**  
Calculates revenue per minute of dwell for every commercial zone — the single most commercially important metric in airport retail.

**What you’d see**  
A ranked table of commercial zones showing revenue per minute of dwell, with median dwell and revenue alongside.

**Why it matters**  
Evaluates zones on conversion efficiency rather than gross sales, sets dwell-adjusted lease pricing, and quantifies the exact financial return of increasing dwell in a zone.

**Example 1**  
Zone A generates a high revenue-per-minute of dwell. Zone B generates a low revenue-per-minute despite similar total revenue. Zone B's tenant is underperforming given the dwell opportunity. The commercial team can benchmark tenants against their dwell opportunity rather than against each other's gross sales.

**Example 2**  
A zone's revenue-per-minute drops sharply after a terminal reconfiguration that added seating nearby. Dwell time in the zone increased (people sit longer) but revenue stayed flat - the extra dwell is passive sitting, not commercial engagement. The revenue-per-minute metric catches what gross dwell time misses: the new dwell is commercially worthless. The seating addition hurt rather than helped the zone's commercial performance.

**Data you’d need to collect**  
- Till data from your shops and food outlets. This needs each concessionaire's agreement, and is usually the longest lead time in the programme.
- Knowing how long each app user stays in a zone.

### Dwell Heatmap × POS
`dwell_heatmap_pos`

**What it measures**  
Overlays spending data onto the dwell heatmap, turning a time-based visualisation into a revenue-based one — where lingering was worth money and where it wasn't.

**What you’d see**  
A floor-plan dwell heatmap with a revenue overlay, showing where lingering converted and where it didn't.

**Why it matters**  
Visually identifies zones where high dwell fails to convert (tenant/merchandising problem) and where short dwell produces high revenue. Good for board and capital-planning meetings.

**Example 1**  
The dwell heatmap shows intense lingering in a food court zone. The revenue overlay confirms high spending - dwell converts well here. An adjacent retail zone also shows strong dwell but the revenue overlay is weak. Same dwell, different commercial outcomes. The retail zone's tenant needs attention.

**Example 2**  
A zone shows high dwell and high revenue on the overlay, but the revenue is entirely from one anchor tenant while three smaller tenants in the same zone generate nothing. The zone-level metric looks healthy, but three of four tenants are failing. The overlay's zone-level granularity masks the store-level problem - this is where Store Entry/Capture Rate analysis is needed.

**Data you’d need to collect**  
- Till data from your shops and food outlets. This needs each concessionaire's agreement, and is usually the longest lead time in the programme.
- Enough position readings to shade a map by how long people linger in each area.

### Store Entry/Capture Rate × Flight (FIDS)
`store_flight`

**What it measures**  
Segments store-level capture rates by flight type — what percentage of passengers on each flight type who passed a store actually entered it.

**What you’d see**  
A ranked table of stores showing capture rate (entries per hundred passers-by) segmented by flight type.

**Why it matters**  
Lets concessionaires and the commercial team evaluate tenant performance fairly against the relevant audience (e.g. a duty-free store's 'low' capture is strong against long-haul passers-by).

**Example 1**  
A duty-free store captures 14% of long-haul international passersby but only 2% of short-haul domestic passengers. This is expected - domestic passengers can't use duty-free. The concessionaire's "low" overall capture rate of 6% is actually a strong 14% when measured against the relevant audience.

**Example 2**  
A bookshop captures passengers from budget airlines at a higher rate than from full-service carriers. Investigation reveals budget airline passengers have longer wait times (earlier arrival, no lounge access) and are more likely to browse. The bookshop's best commercial opportunity isn't the premium passenger - it's the budget traveller with time to kill.

**Data you’d need to collect**  
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.
- Extra beacons at shop entrances, precise enough to tell walking past from going in.

### Store Entry/Capture Rate × Gate
`store_gate`

**What it measures**  
Segments store capture rates by which gates the passers-by were assigned to — whether nearby-gate passengers convert differently than distant-gate transit passengers.

**What you’d see**  
A ranked table of stores showing capture rate segmented by the gate the passers-by were assigned to.

**Why it matters**  
Limited actionability (the team can't change gate assignments to help one store), but can reveal that placement at natural pause points neutralises the gate-distance penalty.

**Example 1**  
A store near gates 15-20 captures 10% of passersby heading to those gates but only 3% of passersby heading to gates 35-40 who are just transiting through. The nearby-gate passengers browse; the distant-gate passengers rush past. This confirms that gate proximity affects capture but doesn't offer the commercial team a lever to pull.

**Example 2**  
A store captures distant-gate passengers at a surprisingly high rate - nearly equal to nearby-gate passengers. Investigation reveals the store is positioned right at a decision point where passengers pause to check signage. The brief pause creates a browsing window. This suggests that store placement at natural pause points (junctions, escalator landings) neutralises the gate-distance penalty.

**Data you’d need to collect**  
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.
- Extra beacons at shop entrances, precise enough to tell walking past from going in.

### Store Entry/Capture Rate × POS
`store_pos`

**What it measures**  
Completes the full conversion funnel: passby -> store entry -> transaction -> revenue, showing entry, purchase, and basket size at the store level.

**What you’d see**  
A full funnel per store — passby, entry, transaction, revenue — with capture rate, purchase rate and average basket.

**Why it matters**  
The most granular tenant-performance metric possible; each funnel stage can be optimised independently (low capture = storefront problem; low in-store conversion = product/pricing/staffing).

**Example 1**  
A store shows 8% capture rate (good) but only 10% in-store conversion (poor) - many people enter but few buy. The problem is inside the store (product, pricing, layout) not at the storefront. The concessionaire can focus improvement efforts on in-store experience rather than wasting money on window displays.

**Example 2**  
A store shows declining overall revenue, and the concessionaire blames reduced footfall. The full funnel reveals footfall past the store is actually up 15%, but capture rate has dropped from 12% to 5%. Something changed at the storefront level - perhaps a neighbouring tenant's renovation blocked the window display, or new signage is directing traffic past without stopping. The footfall blame is wrong; the capture-rate problem is specific and fixable.

**Data you’d need to collect**  
- Till data from your shops and food outlets. This needs each concessionaire's agreement, and is usually the longest lead time in the programme.
- Extra beacons at shop entrances, precise enough to tell walking past from going in.

---

## Passenger Flow & Wayfinding

_Where do passengers actually move, how do gates and routes expose or bypass my commercial zones, and does wayfinding get them there?_

19 capabilities.

### Zone Footfall × Gate
`footfall_gate`

**What it measures**  
Shows how different gate assignments change which zones passengers walk through, quantifying the commercial exposure each gate allocation creates or destroys.

**What you’d see**  
A comparison chart with gate assignment on the x-axis and the share of passengers passing through each commercial zone on the y-axis, one series per zone.

**Why it matters**  
Quantifies the footfall cost of each gate allocation — evidence for seasonal gate planning, justification for commercial investment near underserved gates, and modelling footfall impact before an airline is reassigned.

**Example 1**  
Gates 1-10 route passengers through the main retail zone. Gates 30-40 route passengers through a corridor with no commercial offerings. The data shows gates 30-40 passengers contribute zero footfall to any commercial zone. The commercial team uses this to argue for a pop-up retail unit in the gates 30-40 corridor during seasonal planning.

**Example 2**  
An airline is being considered for a terminal move from Terminal 1 to Terminal 2. The gate assignment data from Terminal 1 shows this airline's passengers contribute 22% of the main duty-free zone's footfall. The commercial team can model the footfall loss to Terminal 1's duty-free before the move happens and present the revenue risk to operations as part of the decision.

**Data you’d need to collect**  
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.
- Knowing which zone each app user is in, so visits to an area can be measured.

### Zone Footfall × Navigation Requests
`footfall_navigation`

**What it measures**  
Shows what share of passengers who requested navigation to a destination subsequently arrived at the zone containing it — measuring wayfinding success rate.

**What you’d see**  
A ranked table of destinations showing the share of navigation requests that ended in arrival at the destination zone.

**Why it matters**  
Product team finds destinations where navigation fails; commercial team measures what percentage of each zone's visitors arrived via AirPal navigation.

**Example 1**  
92% of passengers who request navigation to the food court arrive there within 10 minutes. But only 65% of passengers navigated to a specific gate arrive - many end up at nearby gates first before correcting. Gate navigation needs improvement in a specific terminal section where the gate numbering layout is confusing.

**Example 2**  
Navigation to a pharmacy shows a 95% arrival rate - passengers follow directions accurately. But the zone footfall data shows that navigation-assisted visitors make up only 5% of the pharmacy's total footfall. The wayfinding works perfectly but almost nobody uses it for this destination because the pharmacy is already well-signed and visible. The navigation product adds value for hard-to-find destinations, not for prominent ones.

**Data you’d need to collect**  
- Requests for directions in the app, and whether the passenger arrived.
- Knowing which zone each app user is in, so visits to an area can be measured.

### Zone Dwell Time × Gate
`dwell_gate`

**What it measures**  
Shows how gate location affects dwell in commercial zones — nearby-gate passengers may browse longer, distant-gate passengers rush through.

**What you’d see**  
A chart plotting gate-to-zone distance against median dwell minutes, quantifying the dwell penalty of remote allocations.

**Why it matters**  
Quantifies the dwell penalty of remote gate assignments and, combined with revenue-per-minute, converts it into an estimated revenue difference per gate scenario.

**Example 1**  
Passengers assigned to gates 1-10 (near the main commercial zone) dwell an average of 12 minutes in retail areas. Passengers assigned to gates 30-40 (remote) dwell 4 minutes. The 8-minute dwell gap, multiplied by revenue-per-minute, gives the commercial team a euro value for the dwell penalty of remote gate assignments.

**Example 2**  
A gate that's physically distant from the commercial zone actually shows higher dwell than expected. Investigation reveals that AirPal's time-to-gate feature tells passengers they have 18 minutes to reach that gate, and knowing this makes them comfortable enough to browse. Passengers heading to a gate that's equidistant but in a different direction dwell less - because the walking route passes through a confusing junction that creates anxiety. The dwell penalty isn't just about distance; it's about perceived difficulty.

**Data you’d need to collect**  
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.
- Knowing how long each app user stays in a zone.

### Zone Dwell Time × Navigation Requests
`dwell_navigation`

**What it measures**  
Shows how long passengers who navigated to a zone dwell there versus passengers who arrived without navigation assistance.

**What you’d see**  
A paired bar chart per zone comparing median dwell for navigation-assisted against unassisted arrivals.

**Why it matters**  
Reveals whether confident (navigation-assisted) passengers linger and browse or leave quickly; informs whether navigation should end with a discovery prompt.

**Example 1**  
Passengers who navigated to the food court dwell 14 minutes - they found what they wanted quickly, sat down, and ate. Passengers who arrived without navigation dwell 10 minutes - they spent time deciding where to eat before ordering. Navigation-assisted visitors dwell longer because they eliminate decision friction.

**Example 2**  
Passengers who navigated to a retail zone dwell LESS than organic visitors - 3 minutes versus 8 minutes. They navigated there for a specific purpose (the navigation request was to a specific store), got what they needed, and left. Organic visitors browse more widely. This suggests that for retail zones, the navigation endpoint should be the zone entrance with a "here's what's nearby" prompt rather than the specific store - creating a browsing opportunity rather than a mission-completion exit.

**Data you’d need to collect**  
- Requests for directions in the app, and whether the passenger arrived.
- Knowing how long each app user stays in a zone.

### Traffic Heatmap × Flight (FIDS)
`traffic_heatmap_flight`

**What it measures**  
Filters the terminal traffic heatmap by flight type, showing separate visual overlays of where long-haul, short-haul, and domestic passengers walk.

**What you’d see**  
A floor-plan heatmap shaded by walking intensity, filterable to long-haul, short-haul or domestic passengers.

**Why it matters**  
Reveals that different flight types produce different walking patterns even where aggregate traffic looks uniform; informs retail placement along flight-type-specific routes.

**Example 1**  
The aggregate heatmap shows heavy traffic through the main retail corridor. The flight-filtered view reveals that long-haul passengers walk the full corridor past duty-free, while short-haul passengers cut through a side passage and skip it entirely. Duty-free exposure is only reaching one segment.

**Example 2**  
A new airline begins operating from a terminal, and the commercial team assumes its passengers will follow the same routes as existing carriers. The flight-filtered heatmap shows this airline's passengers cluster near a different set of gates and bypass the main commercial zone entirely - revealing that gate allocation for the new carrier has created a dead zone in what was a high-traffic retail area.

**Data you’d need to collect**  
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.
- Enough position readings across the floor plan to shade a map by how busy each area is.

### Traffic Heatmap × Gate
`traffic_heatmap_gate`

**What it measures**  
Filters the traffic heatmap by gate assignment, visualising which gate allocations route passengers through commercial zones and which bypass them.

**What you’d see**  
A floor-plan heatmap shaded by walking intensity, filtered by gate assignment, showing which allocations route past commercial zones.

**Why it matters**  
A visual communication tool for gate-to-zone routing in planning meetings.

**Example 1**  
The heatmap filtered to gates 20-25 shows a clear traffic trail through the food court and into the retail zone. Filtered to gates 35-40, the trail goes straight down a service corridor. Operations can visually see the commercial exposure difference between gate clusters.

**Example 2**  
Two gate clusters that are equidistant from the commercial zone show very different heatmap patterns. One cluster's passengers spread across the retail area; the other's funnel through a single narrow corridor. The difference is caused by the location of the escalator serving each gate cluster - one opens into the retail zone, the other opens into a transit corridor.

**Data you’d need to collect**  
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.
- Enough position readings across the floor plan to shade a map by how busy each area is.

### Traffic Heatmap × POS
`traffic_heatmap_pos`

**What it measures**  
Overlays transaction data onto the traffic heatmap, mapping spending volumes against passenger flow through each zone.

**What you’d see**  
A floor-plan heatmap shaded by walking intensity with a revenue overlay per zone.

**Why it matters**  
Limited — traffic volume is a blunter denominator than dwell. A high-traffic transit corridor shows a misleadingly bad conversion rate.

**Example 1**  
The heatmap shows heavy traffic through a corridor, but the revenue overlay shows almost zero spending. This looks like a failed retail location - but it's actually a transit corridor where nobody stops. The "conversion problem" is a location format problem. POS × Zone Dwell Time would show this immediately; the heatmap makes it look worse than it is.

**Example 2**  
A low-traffic zone shows surprisingly high revenue-per-visitor on the overlay. Investigation reveals it's a specialist store (watch retailer) that attracts deliberate visitors who sought it out. The heatmap overlay makes it look like a dead zone with a revenue anomaly, when it's actually a high-performing niche store. The heatmap format misrepresents stores that thrive on low-traffic, high-intent visitors.

**Data you’d need to collect**  
- Till data from your shops and food outlets. This needs each concessionaire's agreement, and is usually the longest lead time in the programme.
- Enough position readings across the floor plan to shade a map by how busy each area is.

### Traffic Heatmap × App Search Queries
`traffic_heatmap_search`

**What it measures**  
Filters the traffic heatmap to show only the walking patterns of passengers who searched for a specific category.

**What you’d see**  
A floor-plan heatmap filtered to passengers who searched for a chosen category.

**Why it matters**  
Could show whether category-searchers follow signage efficiently or wander (wayfinding quality by category).

**Example 1**  
The heatmap filtered to "duty-free" searchers shows a direct path from security to the duty-free zone - passengers know where it is and go straight there. Filtered to "pharmacy" searchers, the heatmap shows scattered, wandering paths - passengers can't find the pharmacy. The visual contrast between categories reveals which wayfinding works and which doesn't.

**Example 2**  
Passengers searching for "coffee" show heatmap trails to three different zones - not because they're lost, but because there are multiple coffee options and different passengers choose different ones. The heatmap looks like confusion but it's actually distributed demand across multiple outlets. The pathway flow analysis would distinguish confusion from choice; the heatmap can't.

**Data you’d need to collect**  
- What passengers type into the app's search.
- Enough position readings across the floor plan to shade a map by how busy each area is.

### Traffic Heatmap × Navigation Requests
`traffic_heatmap_navigation`

**What it measures**  
Filters the traffic heatmap to show only passengers actively following navigation directions — the routes the algorithm sends people on.

**What you’d see**  
A floor-plan heatmap filtered to passengers actively following navigation directions.

**Why it matters**  
Primarily a product tool: verify the routing algorithm sends sensible paths and doesn't create bottlenecks; add load-balancing where needed.

**Example 1**  
The navigation heatmap shows that the routing algorithm consistently sends passengers through the main retail walkthrough rather than the shortcut corridor when both routes reach the same destination. This confirms the algorithm is commercially aware - routing through commercial zones when the time penalty is minimal.

**Example 2**  
The navigation heatmap reveals a bottleneck - the algorithm sends 80% of navigating passengers through the same narrow corridor because it's technically the fastest route. This creates congestion at peak times that degrades the experience for everyone in that corridor, including non-navigating shoppers. The algorithm needs a load-balancing feature that distributes navigating passengers across multiple routes.

**Data you’d need to collect**  
- Requests for directions in the app, and whether the passenger arrived.
- Enough position readings across the floor plan to shade a map by how busy each area is.

### Navigation Requests × Flight (FIDS)
`navigation_flight`

**What it measures**  
Shows when and how different flight types use navigation — request frequency, destinations, and time-before-departure when navigation is first used.

**What you’d see**  
A table per flight type showing navigation request rate, the most-requested destinations, and median time before departure at first request.

**Why it matters**  
Product insight: tailor onboarding and navigation detail by inferred passenger type; pre-position wayfinding content for newly launched routes.

**Example 1**  
Long-haul passengers to unfamiliar destinations request navigation 3x more than short-haul commuters. They navigate to gates, lounges, and food - in that order. Short-haul commuters almost never navigate to gates (they know the airport) but occasionally navigate to specific stores. AirPal can simplify the experience for frequent travellers (skip the wayfinding, go straight to discovery) and prioritise navigation for infrequent travellers.

**Example 2**  
Passengers on a newly launched route show extremely high navigation usage for the first three months, then it drops to average levels. The route attracted first-time visitors to the airport who needed wayfinding; once the route matures and repeat travellers dominate, navigation demand drops. AirPal can predict high navigation demand for any newly launched route and pre-position wayfinding content for that terminal area.

**Data you’d need to collect**  
- Requests for directions in the app, and whether the passenger arrived.
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.

### Navigation Requests × Gate
`navigation_gate`

**What it measures**  
Shows navigation request frequency and timing by gate assignment — whether remote-gate passengers request navigation more often or earlier.

**What you’d see**  
A table per gate showing navigation request rate and median time before departure at first request.

**Why it matters**  
Prioritises navigation accuracy in specific terminal areas and can identify physical wayfinding flaws (e.g. confusing level changes) for the facilities team.

**Example 1**  
Passengers at remote gates request navigation 4x more than nearby-gate passengers. They navigate earlier in their journey - immediately after security rather than 30 minutes before boarding. The product team prioritises navigation accuracy and responsiveness for the remote gate area and considers proactive navigation prompts for passengers assigned to distant gates.

**Example 2**  
Gates 20-25 show unexpectedly high navigation requests despite being a moderate distance from security. Investigation reveals the path to these gates involves a confusing level change - passengers need to go up, across, and back down. The physical wayfinding (signs) is poor at the level-change points. AirPal's navigation data has identified a specific terminal design flaw that the airport's facilities team should address with better signage.

**Data you’d need to collect**  
- Requests for directions in the app, and whether the passenger arrived.
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.

### Navigation Requests × Security
`navigation_security`

**What it measures**  
Tests whether passengers who experienced long security waits use navigation more heavily — whether stress increases reliance on wayfinding.

**What you’d see**  
A line chart with security wait band on the x-axis and navigation requests per passenger on the y-axis.

**Why it matters**  
Validates that wayfinding is most valued when passengers most need it; can prompt the app to broaden a stressed passenger's intent beyond just reaching the gate.

**Example 1**  
Long-wait passengers request navigation 2.5x more than short-wait passengers. They're disoriented and anxious after a stressful security experience and rely on the app to tell them where to go. AirPal's wayfinding value proposition is strongest for exactly the passengers who most need help - a positive product finding.

**Example 2**  
Long-wait passengers use navigation but they navigate exclusively to their gate - never to commercial destinations. Short-wait passengers navigate to a mix of gates, food, and shops. The security stress doesn't just increase navigation reliance; it narrows navigation intent to gate-only. The app could intervene after delivering gate navigation by saying "you have X minutes - here's what's nearby" to try to broaden the stressed passenger's intent beyond just reaching the gate.

**Data you’d need to collect**  
- Requests for directions in the app, and whether the passenger arrived.
- Queue times and processing rates from your security operation.

### Dwell Heatmap × Gate
`dwell_heatmap_gate`

**What it measures**  
Shows how different gate assignments change dwell patterns — which allocations produce high commercial-zone dwell and which strand passengers in gate holdrooms.

**What you’d see**  
A floor-plan heatmap shaded by dwell intensity, filtered by gate assignment, contrasting commercial-zone dwell with holdroom dwell.

**Why it matters**  
Quantifies the dwell cost of each gate allocation; justifies capital investment in commercial offerings near high-dwell gate areas that lack retail.

**Example 1**  
Gates 1-15 show distributed dwell across three commercial zones. Gates 30-40 show dwell concentrated entirely at the gate holdroom seating area. The commercial team can visualise that gates 30-40 passengers are physically present in the terminal but commercially unavailable - all their dwell happens where there's nothing to buy.

**Example 2**  
After a lounge opens near gates 30-35, the dwell heatmap for those gates shifts - passengers now dwell in the lounge zone rather than the holdroom. But the lounge is airside and its revenue goes to the lounge operator, not the airport's concession programme. The gate area's dwell has improved but the airport's commercial capture hasn't. The commercial team needs to distinguish lounge dwell from retail dwell.

**Data you’d need to collect**  
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.
- Enough position readings to shade a map by how long people linger in each area.

### Dwell Heatmap × Navigation Requests
`dwell_heatmap_navigation`

**What it measures**  
Shows dwell patterns of passengers who were navigating to a destination — where they paused or lingered along their route.

**What you’d see**  
A floor-plan dwell heatmap for passengers en route to a navigation destination, highlighting where they paused.

**Why it matters**  
Reveals incidental commercial engagement along routes (positive) or confusing junctions where passengers pause (wayfinding friction to fix).

**Example 1**  
Passengers navigating to gates 30-40 consistently pause and dwell briefly in the food court area along the route. They're grabbing a coffee on the way. The navigation route passes through a commercial zone and creates incidental commercial engagement - a positive outcome that validates routing through commercial areas.

**Example 2**  
Passengers navigating to a specific store show high dwell at a junction 50 metres before the store. They're confused - the navigation says "continue straight" but the physical layout presents three options that all look like "straight." The dwell at this junction is wayfinding friction, not commercial engagement. The product team needs to add more specific turn-by-turn guidance at this junction.

**Data you’d need to collect**  
- Requests for directions in the app, and whether the passenger arrived.
- Enough position readings to shade a map by how long people linger in each area.

### Pathway Flow × Flight (FIDS)
`pathway_flight`

**What it measures**  
Shows the dominant walking routes passengers take through the terminal, segmented by flight type.

**What you’d see**  
A route diagram over the floor plan showing dominant walking paths and each path's share of passengers, filterable by flight type.

**Why it matters**  
Explains why routes are popular with certain passenger types and predicts how patterns shift when schedules change; informs retail placement along flight-type-specific routes.

**Example 1**  
Long-haul passengers departing from gates 30-40 consistently take the route through the main retail walkthrough because they have time. Short-haul passengers to the same gates take the shortcut corridor. The commercial team knows the walkthrough retail only reaches the long-haul segment and can plan accordingly.

**Example 2**  
A seasonal route is added - a new weekly charter flight to a holiday destination. The pathway data shows these passengers follow an entirely new route pattern not seen before, clustering around the bureau de change and travel accessories shop rather than the usual duty-free path. The commercial team discovers an unserved passenger segment with distinct needs that existing retail placement ignores.

**Data you’d need to collect**  
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.
- Closely spaced beacons, so the route someone walked can be reconstructed rather than just the zones they visited.

### Pathway Flow × Gate
`pathway_gate`

**What it measures**  
Maps the actual walking routes to each gate, showing at each decision point what percentage take the commercial route versus the shortcut.

**What you’d see**  
A route diagram showing, at each decision point on the way to a gate, the percentage taking the commercial route against the shortcut.

**Why it matters**  
Identifies exactly where passengers bypass commercial zones and quantifies the split ratio; informs signage placement, walkthrough design, and bypass-corridor decisions.

**Example 1**  
At a junction leading to gates 20-30, 65% of passengers take the shortcut corridor while 35% walk through the retail zone. The commercial team calculates the footfall lost to the shortcut and evaluates whether signage, a challenge route, or closing the shortcut would redirect traffic.

**Example 2**  
A walkthrough retail design forces all passengers toward gates 15-25 through the duty-free shop. The pathway data confirms 95% compliance - but also reveals that 40% of those passengers walk through at maximum speed without stopping, while the other 60% slow down and browse. The walkthrough works for exposure but not necessarily for engagement. The bottleneck also creates congestion that degrades the experience for browsers.

**Data you’d need to collect**  
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.
- Closely spaced beacons, so the route someone walked can be reconstructed rather than just the zones they visited.

### Pathway Flow × POS
`pathway_pos`

**What it measures**  
Overlays spending data onto passenger routes, showing revenue generated along each dominant pathway.

**What you’d see**  
A route diagram with revenue attributed along each dominant pathway.

**Why it matters**  
Limited — spending happens at stores, not along routes. Conflates correlation (more stores passed = more spend) with causation.

**Example 1**  
Passengers who took the route through the main retail zone spent more than those who took the shortcut. This is expected - more exposure leads to more spending. But the insight is already captured by zone footfall and capture rate analysis without needing to map revenue onto routes.

**Example 2**  
A route through a quiet corridor shows higher per-passenger spending than the main retail route. Investigation reveals the quiet corridor leads to a single high-end watch retailer whose customers are deliberate, high-spending visitors. The route didn't cause the spending - the destination did. Attributing revenue to routes creates misleading conclusions.

**Data you’d need to collect**  
- Till data from your shops and food outlets. This needs each concessionaire's agreement, and is usually the longest lead time in the programme.
- Closely spaced beacons, so the route someone walked can be reconstructed rather than just the zones they visited.

### Pathway Flow × App Search Queries
`pathway_search`

**What it measures**  
Shows the routes passengers take after searching for a category — the journey from search to destination, and where they get lost or abandon.

**What you’d see**  
A route diagram tracing the journey from search to arrival, marking where passengers deviate or abandon.

**Why it matters**  
Identifies wayfinding failures for specific categories and whether passengers follow AirPal's suggested route versus physical signage.

**Example 1**  
Passengers searching for "pharmacy" frequently overshoot and end up at the wrong end of the concourse before doubling back. The terminal's signage for the pharmacy is failing - it's either missing, confusing, or positioned after the decision point where passengers commit to a direction. AirPal's navigation can fix this digitally, but the airport should also fix the physical signage.

**Example 2**  
Passengers who search for "gate 35" and receive AirPal navigation directions follow the suggested route 85% of the time. But passengers who search for "gate 35" and DON'T tap the navigation prompt follow a completely different route - the route indicated by the terminal's physical signage. The two routes have different commercial exposure. AirPal can choose to route passengers on the commercially richer path, but only if its navigation is more trusted than the physical signs.

**Data you’d need to collect**  
- What passengers type into the app's search.
- Closely spaced beacons, so the route someone walked can be reconstructed rather than just the zones they visited.

### Pathway Flow × Navigation Requests
`pathway_navigation`

**What it measures**  
Compares the route passengers actually took when following navigation versus the route the app suggested — route compliance and deviation points.

**What you’d see**  
A route diagram overlaying the suggested route with the route actually walked, marking deviation points and stating a compliance rate.

**Why it matters**  
High product value: where passengers deviate, the physical environment overrides digital guidance; informs routing weights and congestion-aware routing.

**Example 1**  
The app suggests Route A through the retail zone (adds 90 seconds). 70% of passengers follow it. 30% deviate at a visible shortcut and take Route B. The 70% compliance rate is good but the shortcut is pulling away nearly a third of navigating passengers. The product team can test whether stronger "continue this way" prompts at the deviation point improve compliance.

**Example 2**  
Route compliance drops to 40% for a specific destination during peak hours. Off-peak, compliance is 85%. During peak, the suggested route is congested and passengers instinctively take a less crowded alternative. The navigation algorithm doesn't account for real-time congestion - it always suggests the same route regardless of current conditions. Adding congestion awareness would improve compliance and passenger satisfaction.

**Data you’d need to collect**  
- Requests for directions in the app, and whether the passenger arrived.
- Closely spaced beacons, so the route someone walked can be reconstructed rather than just the zones they visited.

---

## Digital Commerce & Conversion

_Can the app drive real spend — search, browse and navigation into visits and purchases — and can I attribute it for the referral model?_

15 capabilities.

### Zone Footfall × App Search Queries
`footfall_search`

**What it measures**  
Shows what share of passengers who searched for a category (food, pharmacy, duty-free, lounge) subsequently visited each zone — connecting expressed intent to physical movement (search-to-visit conversion).

**What you’d see**  
A conversion funnel per category — searched, then visited the zone containing it — expressed as a search-to-visit rate.

**Why it matters**  
Reveals whether passengers who want something actually reach it, and surfaces latent demand (searches for categories that don't exist), giving evidence to recruit new concessions.

**Example 1**  
Of the passengers who search for a pharmacy in the app, only about one in eight reaches the zone where it sits. The 87% drop-off points to a wayfinding or visibility problem. Passengers want the pharmacy and either cannot find it or give up on the way. The commercial team can review signage, app prompts, or move the pharmacy to a busier zone.

**Example 2**  
Passengers frequently search for "prayer room" but no prayer room exists in the terminal. The searches spike during specific flight departure windows (routes to Muslim-majority countries). The commercial team now has quantified demand - with search volume, timing, and the flight types generating the demand - to justify building a prayer room in a specific location and present the case to terminal management with data rather than assumption.

**Data you’d need to collect**  
- What passengers type into the app's search.
- Knowing which zone each app user is in, so visits to an area can be measured.

### Zone Footfall × Commerce Interaction
`footfall_commerce`

**What it measures**  
Shows what share of passengers who interacted with commerce features (browsed menus, viewed listings, tapped ordering links) subsequently visited the zone containing that outlet — the digital-to-physical conversion rate.

**What you’d see**  
A conversion funnel per outlet — listing viewed, then zone visited — expressed as a browse-to-visit rate.

**Why it matters**  
Measures conversion from digital browsing to physical visit (online-to-offline attribution), quantifying the commerce layer as a demand-generation channel.

**Example 1**  
Two in five passengers who browse a restaurant's menu in the app go on to visit the food court zone. That 40% digital-to-physical conversion rate shows the restaurant's AirPal listing brings real foot traffic. AirPal can price the commerce layer on demonstrated demand generation.

**Example 2**  
A duty-free store's listing gets high browse rates but low physical visit conversion - only 10%. Investigation reveals the listing shows prices that passengers perceive as uncompetitive (they checked online prices while browsing). The digital commerce feature is actually deterring visits because it enables price comparison. The concessionaire needs to either improve pricing or change the listing to emphasise exclusivity, limited editions, or experience rather than price.

**Data you’d need to collect**  
- Taps on menus, listings and ordering links in the app.
- Knowing which zone each app user is in, so visits to an area can be measured.

### Zone Dwell Time × App Search Queries
`dwell_search`

**What it measures**  
Shows how long passengers who searched for a category dwell in the zone containing it, compared to passengers who arrived without search intent (the dwell premium of intent).

**What you’d see**  
A paired bar chart per zone comparing median dwell for passengers who searched a relevant category against those who didn't, with the dwell premium as a percentage.

**Why it matters**  
If intent-bearing passengers dwell longer, stimulating pre-visit intent becomes one of the most effective levers for increasing commercially productive dwell.

**Example 1**  
Passengers who searched for "restaurants" before visiting the food court dwell an average of 16 minutes. Passengers who arrived without searching dwell 6 minutes. The 10-minute dwell premium from intent means that every search AirPal stimulates is worth 10 additional minutes of commercial engagement in that zone.

**Example 2**  
Passengers who searched for "lounge" and then visited a retail zone (not a lounge) dwell only 2 minutes - they're passing through, not shopping. Their search intent was for something else, and their presence in the retail zone is accidental. Counting their dwell as "commercial engagement" would overstate the zone's performance. The search data allows the commercial team to strip out misattributed dwell from passengers who were headed elsewhere.

**Data you’d need to collect**  
- What passengers type into the app's search.
- Knowing how long each app user stays in a zone.

### Zone Dwell Time × Commerce Interaction
`dwell_commerce`

**What it measures**  
Shows whether passengers who interacted with commerce features dwell longer in the relevant zone — whether digital pre-engagement increases physical engagement.

**What you’d see**  
A paired bar chart per zone comparing median dwell for passengers who browsed the outlet digitally beforehand against those who didn't.

**Why it matters**  
If commerce-pre-engaged passengers dwell longer, it justifies investment in commerce-layer content quality (better menus, photos, descriptions).

**Example 1**  
Passengers who browsed a restaurant's menu in the app dwell 18 minutes in the food court. Non-engagers dwell 6 minutes. Digital pre-engagement triples dwell time - the passenger arrived with a plan, ordered confidently, and stayed to eat. Non-engagers wandered, couldn't decide, and left.

**Example 2**  
Passengers who browsed multiple store listings (3+ stores) before visiting a retail zone actually dwell LESS per store than those who browsed one listing. The multi-browsers are comparison shopping - they visit each store briefly, compare, and buy at one. The single-listing browsers are committed - they go to one store and spend time there. High digital engagement doesn't always mean high physical dwell; it can mean efficient, purposeful shopping with less dwell per location.

**Data you’d need to collect**  
- Taps on menus, listings and ordering links in the app.
- Knowing how long each app user stays in a zone.

### App Search Queries × POS
`search_pos`

**What it measures**  
Correlates what passengers searched for with what was actually purchased — testing whether expressed intent predicts purchasing behaviour.

**What you’d see**  
A matching table pairing search category with subsequent purchase category, showing the share of searches followed by a related transaction.

**Why it matters**  
Gives each search query a quantifiable revenue value (foundation for pricing AirPal's commerce feature) and reveals unmet demand (searches with zero matching purchases).

**Example 1**  
Passengers who searched for "whisky" purchased from the spirits section at 8x the rate of non-searchers. At a known average transaction value, each "whisky" search in AirPal is worth a calculable euro amount to the duty-free concessionaire. AirPal can now price its search-driven traffic based on demonstrated revenue conversion, not theoretical footfall.

**Example 2**  
Passengers search for "healthy food" at high rates but purchase rates at F&B outlets are no higher than non-searchers. Investigation reveals the terminal's F&B options don't include anything passengers consider "healthy" - they search, don't find what they want, and either eat something else reluctantly or don't eat at all. The search data reveals unmet demand that POS data alone would never show - people didn't buy because what they wanted doesn't exist, not because they didn't want to buy.

**Data you’d need to collect**  
- What passengers type into the app's search.
- Till data from your shops and food outlets. This needs each concessionaire's agreement, and is usually the longest lead time in the programme.

### Traffic Heatmap × Commerce Interaction
`traffic_heatmap_commerce`

**What it measures**  
Filters the traffic heatmap to show only passengers who interacted with commerce features — where digitally engaged passengers physically go.

**What you’d see**  
A floor-plan heatmap filtered to passengers who engaged with commerce features.

**Why it matters**  
Limited standalone value; a visual version of Commerce x Zone Footfall.

**Example 1**  
The commerce-filtered heatmap shows clear trails from the post-security area to specific F&B outlets - digitally engaged passengers go directly to where they browsed. The visual confirms that commerce interactions drive purposeful movement, not random wandering.

**Example 2**  
The heatmap shows commerce-engaged passengers visiting zones that DON'T match their browse history - they browsed Restaurant A but visited the zone containing Restaurant B. Either they changed their mind en route, or Restaurant B intercepted them with a more compelling offer. The commerce listing created intent but the physical environment redirected it. This suggests placing commerce-listed outlets in visible locations rather than relying on digital-only discovery.

**Data you’d need to collect**  
- Taps on menus, listings and ordering links in the app.
- Enough position readings across the floor plan to shade a map by how busy each area is.

### Navigation Requests × POS
`navigation_pos`

**What it measures**  
Tests whether passengers who used navigation to reach a commercial destination spent more than those who found it on their own.

**What you’d see**  
A comparison of transaction rate and average basket for navigation-assisted arrivals against unassisted arrivals at the same outlet.

**Why it matters**  
Shows whether wayfinding delivers commercially ready passengers; a possible argument for concessionaires to invest in their AirPal listings (navigated-to = higher basket).

**Example 1**  
Navigation-assisted visitors to the food court spend roughly the same as organic visitors. The navigation feature delivers commercially equivalent passengers - they were going to eat anyway, and wayfinding just got them there faster. The product works as intended without degrading commercial quality.

**Example 2**  
Navigation-assisted visitors to a specific store spend MORE per transaction than organic visitors. The navigation removed the browsing and comparison phase - the passenger went directly to that store, already committed. They spent more per visit because they weren't comparison shopping. Navigation creates committed buyers, not browsers. This is a powerful argument for concessionaires to invest in their AirPal listings - being the navigated-to destination means higher basket sizes.

**Data you’d need to collect**  
- Requests for directions in the app, and whether the passenger arrived.
- Till data from your shops and food outlets. This needs each concessionaire's agreement, and is usually the longest lead time in the programme.

### Dwell Heatmap × Commerce Interaction
`dwell_heatmap_commerce`

**What it measures**  
Shows dwell patterns of passengers who interacted with commerce features — where they lingered after browsing digital content.

**What you’d see**  
A floor-plan dwell heatmap filtered to passengers who engaged with commerce features.

**Why it matters**  
Can pinpoint a 'hesitation zone' just outside a store (browsed the listing, walked over, didn't enter), informing exterior merchandising.

**Example 1**  
Commerce-engaged passengers show concentrated dwell at their browsed destination - confirming that digital intent translates to physical presence and lingering. The visual validates the commerce feature's effectiveness at driving engaged visits.

**Example 2**  
Passengers who browsed a store listing show high dwell just OUTSIDE the store - in the corridor nearby. They're hesitating. They looked at the listing, walked to the area, but didn't enter. The dwell heatmap pinpoints the hesitation zone. This could inform the store's exterior merchandising - if people are pausing outside, the window display or entrance needs to convert that hesitation into entry.

**Data you’d need to collect**  
- Taps on menus, listings and ordering links in the app.
- Enough position readings to shade a map by how long people linger in each area.

### Commerce Interactions × Flight (FIDS)
`commerce_flight`

**What it measures**  
Shows which flight types engage with commerce features (browsing menus, viewing listings, tapping ordering links) and what categories they browse.

**What you’d see**  
A table per flight type showing commerce engagement rate and the mix of categories browsed.

**Why it matters**  
Identifies which segments are receptive to digital commerce and what they want; informs concessionaire content strategy and reveals latent demand by route.

**Example 1**  
Passengers on long-haul flights browse duty-free and luxury listings heavily starting 90 minutes before departure. Domestic passengers almost exclusively browse F&B. The commerce feature's content strategy should prioritise duty-free listings with rich imagery for long-haul windows and F&B menus with quick-order options for domestic windows.

**Example 2**  
Passengers on flights to a specific country browse "electronics" at high rates but the terminal has no electronics retailer. The commerce data reveals latent demand segmented by route - a specific passenger population wants a product category that doesn't exist. The commercial team can recruit an electronics concession and project its revenue based on the volume of search/browse demand from that route, segmented by flight frequency and passenger load.

**Data you’d need to collect**  
- Taps on menus, listings and ordering links in the app.
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.

### Commerce Interactions × Gate
`commerce_gate`

**What it measures**  
Shows whether passengers at different gates engage with commerce features differently — nearby-gate passengers may browse more.

**What you’d see**  
A bar chart with gate on the x-axis and commerce engagement rate on the y-axis.

**Why it matters**  
Reveals opportunities like mobile ordering / gate delivery for remote-gate passengers who browse heavily at the gate but won't walk back to the commercial zone.

**Example 1**  
Passengers at nearby gates browse commerce listings for an average of 4 minutes. Passengers at remote gates browse for 1.5 minutes. The remote-gate passengers engage less because they prioritise reaching their gate. AirPal's commerce feature should adapt - showing remote-gate passengers only "on your route" options rather than full browsing.

**Example 2**  
Remote-gate passengers browse commerce listings heavily AFTER reaching their gate - while sitting in the holdroom waiting. Their pre-gate commerce engagement is low but their at-gate engagement is high. They browse menus and store listings with no intention of walking back to the commercial zone. This reveals an opportunity for mobile ordering or gate-delivered services - passengers at remote gates want to buy but won't walk back. A delivery or click-and-collect service would monetise this captive, intent-bearing audience.

**Data you’d need to collect**  
- Taps on menus, listings and ordering links in the app.
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.

### Commerce Interactions × POS
`commerce_pos`

**What it measures**  
Tests whether passengers who browsed a store's listing subsequently purchased from that store — the digital-to-transaction conversion rate.

**What you’d see**  
A conversion funnel per outlet — listing viewed, then transaction — expressed as a browse-to-purchase rate.

**Why it matters**  
Directly measures the commerce referral conversion rate that underpins AirPal's referral-commission revenue model; essential for pricing the commerce layer.

**Example 1**  
One in five passengers who browse a restaurant's menu in the app goes on to buy from it. At a known average basket size, that 20% conversion rate gives every menu browse a calculable value. AirPal can price its referral commission against demonstrated conversion.

**Example 2**  
A store's commerce listing gets high browse rates and decent visit rates, but POS shows the purchases are for different products than what the listing highlighted. The listing promoted premium items, but visitors bought lower-priced accessories. The digital engagement drove physical visits successfully, but the in-store experience redirected spending away from the promoted products. The concessionaire's listing strategy and in-store merchandising are misaligned - the listing creates expectations that the store experience doesn't fulfil.

**Data you’d need to collect**  
- Taps on menus, listings and ordering links in the app.
- Till data from your shops and food outlets. This needs each concessionaire's agreement, and is usually the longest lead time in the programme.

### Pathway Flow × Commerce Interaction
`pathway_commerce`

**What it measures**  
Shows the routes passengers took after interacting with commerce features — direct navigation to the browsed outlet or continued exploration.

**What you’d see**  
A route diagram of paths taken after a commerce interaction, separating direct approach to the browsed outlet from continued browsing.

**Why it matters**  
Reveals whether commerce interactions create purposeful direct navigation or comparison-shopping detours; informs whether to show a 'navigate now' prompt after a browse.

**Example 1**  
70% of passengers who browsed a restaurant listing walk directly there within 10 minutes. The commerce feature functions as a conversion tool - digital browse leads to immediate physical visit with purposeful routing. The 30% who don't visit may have been deterred by something in the listing or found an alternative.

**Example 2**  
Passengers who browsed a store listing and then walked to the zone took an unexpected route - not the direct path but a longer route through a competing retail area. They browsed the competitor on the way. The commerce interaction created intent but also triggered comparison shopping behaviour. The concessionaire might prefer that AirPal's navigation prompts offer the direct route immediately after a browse to prevent competitive interception.

**Data you’d need to collect**  
- Taps on menus, listings and ordering links in the app.
- Closely spaced beacons, so the route someone walked can be reconstructed rather than just the zones they visited.

### Store Entry/Capture Rate × App Search Queries
`store_search`

**What it measures**  
Compares capture rates between passengers who searched for a relevant category before passing a store versus those who didn't — the conversion impact of expressed intent.

**What you’d see**  
A paired bar chart per store comparing capture rate for passers-by who had searched a relevant category against those who hadn't.

**Why it matters**  
The most direct measure of how intent translates to store-level behaviour; lets AirPal value each generated search query and shows how passengers categorise stores versus how retailers do.

**Example 1**  
Passengers who searched for "watches" and walked past the watch store entered at 22%. Passengers who walked past without searching entered at 4%. The 18-percentage-point capture premium from intent means every search AirPal stimulates for a relevant category dramatically increases that store's capture. The concessionaire can calculate the value of each AirPal-generated search query.

**Example 2**  
Passengers who searched for "gifts" walk past a luxury jewellery store and enter at 12% - much higher than the 2% organic capture rate. But the jewellery store doesn't consider itself a "gift" shop. The search data reveals that passengers categorise stores differently than retailers categorise themselves. The store could increase capture further by positioning itself as a gift destination in AirPal's commerce listings - aligning its digital presence with how passengers actually think about it.

**Data you’d need to collect**  
- What passengers type into the app's search.
- Extra beacons at shop entrances, precise enough to tell walking past from going in.

### Store Entry/Capture Rate × Navigation Requests
`store_navigation`

**What it measures**  
Shows whether passengers navigated past a store (en route to a destination) entered it at a different rate than those who passed without navigation.

**What you’d see**  
A paired bar chart per store comparing capture rate for passers-by who were navigating against those who weren't.

**Why it matters**  
Tests whether the routing algorithm is a commercial asset or creates tunnel vision that suppresses browsing — informs whether to route for shortest path or commercial exposure.

**Example 1**  
Passengers routed past a chocolate shop on the way to their gate enter at 7%. Passengers who walked past the same shop without navigation enter at 5%. The routing creates a modest capture uplift - the navigation draws attention to the store as the passenger passes. Across thousands of navigation requests per day, the incremental entries add up.

**Example 2**  
Navigation-routed passengers enter a store at LOWER rates than organic passersby. They're in navigation mode - following the blue line to their destination - and mentally tuned out from their surroundings. The navigation creates a tunnel-vision effect that actually suppresses browsing. This means the routing algorithm should NOT route through commercial zones during active navigation. Instead, it should deliver the passenger to their destination quickly and THEN suggest nearby commercial opportunities once they've arrived.

**Data you’d need to collect**  
- Requests for directions in the app, and whether the passenger arrived.
- Extra beacons at shop entrances, precise enough to tell walking past from going in.

### Store Entry/Capture Rate × Commerce Interaction
`store_commerce`

**What it measures**  
Compares store entry rates between passengers who interacted with that store's commerce listing versus those who didn't — the digital-to-physical store entry conversion rate.

**What you’d see**  
A paired bar chart per store comparing capture rate for passers-by who viewed that store's listing against those who didn't.

**Why it matters**  
The core justification for AirPal's commerce referral revenue model; shows the listing can be the single most effective driver of store entry — and that value depends on listing content quality.

**Example 1**  
Passengers who viewed a store's listing enter at 28%. Non-viewers enter at 5%. The commerce listing is the single most effective driver of store entry - more impactful than window displays, signage, or location. The concessionaire can calculate the value of each listing view in terms of incremental store entries.

**Example 2**  
A store's listing shows high view counts but its entry rate from viewers is only 8% - barely above the 5% organic rate. The listing isn't converting digital interest to physical visits. Investigation reveals the listing has poor photos and no compelling description - it reads like a directory entry, not an invitation. The concessionaire invests in better listing content (professional photos, menu highlights, limited-time offers) and the viewer entry rate jumps to 22%. The commerce feature's value depends entirely on content quality - a lesson for AirPal's onboarding of new concessionaires.

**Data you’d need to collect**  
- Taps on menus, listings and ordering links in the app.
- Extra beacons at shop entrances, precise enough to tell walking past from going in.

---

## Engagement & Gamification ROI

_Is engagement actually worth money, and how do I price sponsored challenges on demonstrated uplift?_

18 capabilities.

### Zone Footfall × Challenge Completions
`footfall_challenge`

**What it measures**  
Shows the footfall increase in zones where challenges end — comparing zone traffic before/after deployment and between challenge-attributed and organic visitors.

**What you’d see**  
A before-and-after bar chart of each zone's share of traffic, with challenge-attributed and organic visitors as separate series.

**Why it matters**  
Quantifies the incremental footfall gamification delivers to each zone — the primary proof-of-value metric for sponsored challenges and AirPal's SaaS subscription.

**Example 1**  
A challenge ending in the duty-free zone is deployed for two weeks. Zone footfall during challenge weeks is 18% higher than the two weeks prior. Of the additional visitors, 70% are directly attributed to challenge completion (they followed the challenge route). The commercial team can present the concessionaire with a precise incremental footfall number driven by AirPal.

**Example 2**  
A challenge ending in a quiet retail zone increases footfall by 40% - but the zone's conversion rate drops. Investigation reveals the challenge attracted passengers who were just completing the game, not shopping. They entered the zone, completed the challenge, and left. Footfall increased but commercially productive footfall didn't. This is critical feedback for challenge design - challenges need to end in a way that transitions the passenger from gaming mode to browsing mode, not just deliver a body to a location.

**Data you’d need to collect**  
- The in-app challenges, and a record of which were completed and where.
- Knowing which zone each app user is in, so visits to an area can be measured.

### Zone Dwell Time × Challenge Completions
`dwell_challenge`

**What it measures**  
Compares dwell in a zone between passengers who arrived via a challenge versus organically — whether gamification produces commercially productive lingering or just a quick visit.

**What you’d see**  
A paired bar chart per zone comparing median dwell for challenge-referred against organic arrivals.

**Why it matters**  
Assesses whether challenges deliver engaged visitors or drive-by traffic; drives sponsored-challenge pricing (footfall + dwell is worth more than footfall alone).

**Example 1**  
Challenge-driven visitors to a retail zone dwell an average of 11 minutes. Organic visitors dwell 4 minutes. The gamification isn't just routing passengers to the zone - it's keeping them there nearly three times longer. The challenge creates a browsing mindset that persists after completion.

**Example 2**  
A challenge ending in a food court zone shows challenge visitors dwelling LESS than organic visitors - 5 minutes versus 8 minutes. The challenge participants completed the game and moved on to the next challenge, while organic visitors were there to eat and stayed longer. The challenge successfully delivered footfall but failed to transition passengers into food court engagement. The challenge design needs a "reward" mechanic that encourages staying (e.g., a discount at a nearby restaurant unlocked on completion).

**Data you’d need to collect**  
- The in-app challenges, and a record of which were completed and where.
- Knowing how long each app user stays in a zone.

### Zone Dwell Time × Active/Passive Engagement
`dwell_active_passive`

**What it measures**  
Splits dwell into active dwell (app interactions during the dwell period) and passive dwell (stationary, no engagement) — commercially productive presence versus inert sitting.

**What you’d see**  
A stacked bar per zone splitting total dwell into active and passive dwell, tracked as a ratio over time.

**Why it matters**  
AirPal's core ROI metric: tracks the active/passive dwell ratio over time and whether gamification converts passive dwell into active engagement, with a calculable value.

**Example 1**  
A zone shows 14 minutes average dwell. Active/passive split reveals 5 minutes active, 9 minutes passive. The zone has a passive dwell problem - most of the time passengers spend there is commercially inert. After deploying targeted challenges, the split shifts to 8 minutes active, 6 minutes passive. AirPal converted 3 minutes per passenger from passive to active - and if active minutes generate more revenue, that conversion has a calculable euro value.

**Example 2**  
A food court zone shows 12 minutes active dwell and 3 minutes passive dwell - a healthy ratio. But the "active" classification includes passengers who are using the app to browse OTHER zones' commerce listings while eating. They're digitally active but their activity is generating value for a different zone. The food court's 12 minutes of "active dwell" includes engagement that will benefit a retail store across the terminal. Active dwell in a zone doesn't mean active engagement WITH that zone.

**Data you’d need to collect**  
- A rule for telling an actively engaged passenger from one who simply has the app open.
- Knowing how long each app user stays in a zone.

### Challenge Completions × Flight (FIDS)
`challenge_flight`

**What it measures**  
Shows challenge completion rates segmented by flight type — which passenger segments engage most with gamification.

**What you’d see**  
A bar chart with flight type on the x-axis and challenge completion rate on the y-axis.

**Why it matters**  
Optimises challenge targeting by segment and lets sponsored-challenge buyers pick time slots aligned to the most responsive flight types (segment-based pricing).

**Example 1**  
Long-haul leisure passengers complete challenges at 35% rate. Short-haul business passengers complete at 8%. The gamification resonates overwhelmingly with leisure travellers who have time and a playful mindset. AirPal schedules sponsored challenges for windows when long-haul leisure flights are departing and charges premium rates for those slots.

**Example 2**  
A specific route - weekend flights to a party destination - shows the highest challenge completion rate of any segment at 52%. These passengers are young, tech-savvy, and in a celebratory mood. A nightlife or entertainment brand sponsors a challenge targeting specifically this route's departure window. The targeting precision (specific route, specific day, specific passenger profile) commands a premium price because the audience is perfectly matched. No other advertising channel in the airport can offer this level of targeting.

**Data you’d need to collect**  
- The in-app challenges, and a record of which were completed and where.
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.

### Challenge Completions × Gate
`challenge_gate`

**What it measures**  
Shows whether passengers assigned to different gates complete challenges at different rates — whether gate location affects willingness to engage.

**What you’d see**  
A bar chart with gate on the x-axis and challenge completion rate on the y-axis, ordered by distance from the commercial core.

**Why it matters**  
Adjusts challenge design by gate (shorter challenges for remote gates). Also validates the core thesis: removing time-pressure anxiety (via time-to-gate reassurance) unlocks engagement.

**Example 1**  
Passengers at gates 1-15 (near commercial zone, short walk to gate) complete challenges at 30%. Passengers at gates 35-40 (remote) complete at 18%. The 12-point gap suggests remote-gate passengers feel time pressure that suppresses engagement. AirPal deploys shorter, simpler challenges for remote-gate passengers and reserves the longer exploratory challenges for nearby-gate passengers.

**Example 2**  
After AirPal deploys the time-to-gate reassurance feature ("you have 22 minutes to reach your gate"), challenge completion rates at remote gates rise from 18% to 27% - closing most of the gap with nearby gates. The time pressure wasn't about actual time scarcity; it was about perceived time scarcity. Removing the anxiety unlocked engagement. This is the strongest possible validation of AirPal's core thesis: anxiety suppresses commercial engagement, and removing it unlocks it.

**Data you’d need to collect**  
- The in-app challenges, and a record of which were completed and where.
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.

### Challenge Completions × POS
`challenge_pos`

**What it measures**  
Correlates challenge completions with subsequent purchases — whether passengers who completed a challenge near a commercial zone actually spent money there.

**What you’d see**  
A comparison of transaction rate and average basket for challenge completers against a matched organic group, with the uplift stated as a percentage.

**Why it matters**  
The ultimate ROI metric for gamification and sponsored challenges; sponsored-challenge pricing grounded in demonstrated revenue uplift.

**Example 1**  
Passengers who completed a challenge ending in the duty-free zone spent an average measurable amount within 30 minutes. Non-challenge visitors to the same zone in the same time window spent less. The difference, multiplied by challenge completions per day, gives the daily revenue uplift directly attributable to that challenge. The concessionaire who sponsored the challenge can see exact ROI.

**Example 2**  
A challenge drives footfall and dwell to a retail zone, but POS data shows no spending uplift - challenge completers spend the same as organic visitors. The challenge successfully delivered engaged visitors but the retail offer didn't convert them. This isn't a failure of gamification; it's a failure of the retail experience. The challenge did its job (delivered an audience); the store didn't do its job (convert them). This distinction matters enormously - it protects AirPal from being blamed for a concessionaire's conversion problem.

**Data you’d need to collect**  
- The in-app challenges, and a record of which were completed and where.
- Till data from your shops and food outlets. This needs each concessionaire's agreement, and is usually the longest lead time in the programme.

### Traffic Heatmap × Challenge Completions
`traffic_heatmap_challenge`

**What it measures**  
Shows the visual change in terminal traffic before and after challenge deployment — the heatmap shifts as passengers follow challenge routes.

**What you’d see**  
Paired floor-plan heatmaps showing walking intensity before and after a challenge went live.

**Why it matters**  
A compelling before/after visual for pitch decks and investor presentations.

**Example 1**  
Before challenge deployment, the heatmap shows heavy traffic on the direct-to-gate corridor and light traffic through the retail zone. After deployment, the retail zone shows significantly more traffic. The before/after visual makes AirPal's impact immediately obvious to anyone in the room - no numbers needed to understand the shift.

**Example 2**  
A challenge is deployed but the heatmap barely changes. Investigation reveals the challenge route closely follows the path most passengers were already taking - the challenge isn't redirecting traffic, it's gamifying the existing route. The footfall numbers confirm no incremental visitors. The challenge needs redesigning to route passengers through underserved commercial zones rather than reinforcing existing patterns.

**Data you’d need to collect**  
- The in-app challenges, and a record of which were completed and where.
- Enough position readings across the floor plan to shade a map by how busy each area is.

### Traffic Heatmap × Active/Passive Engagement
`traffic_heatmap_active_passive`

**What it measures**  
Filters the traffic heatmap to show only actively engaged passengers — where the commercially receptive audience walks versus the full population.

**What you’d see**  
Paired floor-plan heatmaps comparing where actively engaged passengers walk against the full panel.

**Why it matters**  
A strong presentation visual showing engaged users concentrated in commercial zones rather than at gates; can reveal infrastructure 'cold spots' (poor signal).

**Example 1**  
The full heatmap shows heavy traffic everywhere. The active-only heatmap shows traffic concentrated in commercial zones and along challenge routes, with gate areas nearly empty. The contrast instantly communicates that AirPal's engaged users are in commercial areas, not sitting at gates.

**Example 2**  
The active-only heatmap reveals a "cold spot" - a commercial zone where almost no active engagement occurs despite moderate traffic. Every other zone shows active users; this one doesn't. Investigation reveals the zone has poor mobile signal (thick walls, underground location), causing the app to function poorly there. The engagement problem isn't about the zone's commercial offer - it's about infrastructure. Improving connectivity in that zone would likely unlock engagement.

**Data you’d need to collect**  
- A rule for telling an actively engaged passenger from one who simply has the app open.
- Enough position readings across the floor plan to shade a map by how busy each area is.

### Dwell Heatmap × Challenge Completions
`dwell_heatmap_challenge`

**What it measures**  
Shows the visual change in terminal dwell patterns before and after challenge deployment.

**What you’d see**  
Paired floor-plan dwell heatmaps showing dwell before and after a challenge went live.

**Why it matters**  
A compelling presentation visual for investor decks and airport prospect pitches; can reveal challenges cannibalising a nearby zone's dwell.

**Example 1**  
Before challenge deployment, the dwell heatmap shows intense dwell at gate holdrooms and minimal dwell in a secondary retail zone. After deployment, the secondary zone lights up with new dwell activity from challenge participants. The visual tells the story: AirPal moved passenger engagement from gate-sitting to commercial-zone-browsing.

**Example 2**  
The dwell heatmap after challenge deployment shows increased dwell in the challenge destination zone - but also decreased dwell in a nearby zone. The challenge didn't create net new dwell; it redistributed existing dwell. Passengers who would have browsed Zone A are now going to Zone B instead. If Zone A's concessionaire is paying for that traffic, AirPal needs to ensure challenges don't cannibalise one client's dwell to benefit another.

**Data you’d need to collect**  
- The in-app challenges, and a record of which were completed and where.
- Enough position readings to shade a map by how long people linger in each area.

### Dwell Heatmap × Active/Passive Engagement
`dwell_heatmap_active_passive`

**What it measures**  
Shows separate dwell heatmaps for actively engaged versus passive passengers — where commercial engagement concentrates versus where passive sitting concentrates.

**What you’d see**  
Paired floor-plan dwell heatmaps separating active dwell from passive dwell.

**Why it matters**  
The contrast is the pitch: 'this is where your passengers sit doing nothing; this is where our passengers engage with your commercial zone.' Can reveal mis-placed challenge checkpoints.

**Example 1**  
Side-by-side heatmaps: passive dwell is intense at gate holdrooms and near charging stations. Active dwell is intense in the retail zone, food court, and duty-free. The airport's entire passive audience is sitting at gates; AirPal's active audience is in commercial areas. The visual is the pitch.

**Example 2**  
The active dwell heatmap shows a surprising hotspot in a non-commercial area - a corridor between two retail zones. Active users are pausing there because it's where a challenge checkpoint is placed. The challenge design accidentally created a dwell cluster in a corridor with no commercial value. Moving the checkpoint 30 metres into the adjacent retail zone would redirect that active dwell to a commercially productive location.

**Data you’d need to collect**  
- A rule for telling an actively engaged passenger from one who simply has the app open.
- Enough position readings to shade a map by how long people linger in each area.

### Pathway Flow × Challenge Completions
`pathway_challenge`

**What it measures**  
Shows the routes passengers took completing a challenge versus the routes they would have taken without it — directly measuring gamification-driven rerouting.

**What you’d see**  
Paired route diagrams comparing the paths challenge participants took against their likely route without it.

**Why it matters**  
Shows which corridors gained/lost traffic from challenges and quantifies the split-ratio change at decision points; informs challenge design.

**Example 1**  
Before the challenge, 80% of passengers to gates 25-35 took the shortcut corridor. After challenge deployment, 55% follow the route through the commercial zone to complete the challenge. The challenge redirected 25% of gate-bound traffic through the retail area - a quantifiable routing change directly attributable to gamification.

**Example 2**  
A challenge is designed to route passengers through a new retail zone, but pathway data shows participants take an unexpected detour - they follow the challenge route but cut through a service corridor that wasn't part of the design. The physical environment (a visible shortcut) overrides the digital guidance. The challenge route needs redesigning, or the service corridor needs closing during operating hours. Without pathway data, AirPal would only see the destination was reached, not that the route was wrong.

**Data you’d need to collect**  
- The in-app challenges, and a record of which were completed and where.
- Closely spaced beacons, so the route someone walked can be reconstructed rather than just the zones they visited.

### Pathway Flow × Active/Passive Engagement
`pathway_active_passive`

**What it measures**  
Compares routes taken by actively engaged versus passive passengers — whether engagement changes the physical path through the terminal.

**What you’d see**  
Paired route diagrams comparing the paths of actively engaged and passive passengers.

**Why it matters**  
Supports positioning AirPal as a traffic-management tool, not just entertainment (engaged passengers take commercially richer routes). Best combined with dwell data.

**Example 1**  
Active passengers follow the route through the main retail walkthrough 75% of the time. Passive passengers take the shortcut corridor 60% of the time. Engagement correlates with commercial route choice - active passengers are more willing to take the longer, commercially richer path because they're not anxious about time.

**Example 2**  
Active and passive passengers take identical routes - no difference. But active passengers STOP at different points along the route. Both groups walk the same path, but active passengers pause at challenge checkpoints and store entrances while passive passengers walk straight through. The engagement difference isn't in route choice but in stopping behaviour along the same route. Pathway flow analysis alone misses this - it needs to be combined with dwell data to capture the full picture.

**Data you’d need to collect**  
- A rule for telling an actively engaged passenger from one who simply has the app open.
- Closely spaced beacons, so the route someone walked can be reconstructed rather than just the zones they visited.

### Active/Passive Engagement × Flight (FIDS)
`active_passive_flight`

**What it measures**  
Shows the active engagement rate segmented by flight type — which segments are most and least receptive to AirPal's engagement features.

**What you’d see**  
A bar chart with flight type on the x-axis and active engagement rate on the y-axis.

**Why it matters**  
Informs product strategy — e.g. a utility-focused 'business mode' for low-engagement business segments rather than forcing gamification.

**Example 1**  
Long-haul leisure passengers: 65% active engagement. Short-haul business passengers: 15% active engagement. The gamification model works for leisure but fails for business. AirPal's product roadmap should include a "business mode" - fast navigation, lounge finder, express ordering - that serves the business segment's utility needs rather than trying to make them play games.

**Example 2**  
A specific airline's passengers show 45% active engagement - significantly higher than other airlines serving similar routes. Investigation reveals this airline promotes AirPal in its pre-flight communications and offers a small loyalty bonus for challenge completion. The engagement difference isn't about passenger type - it's about airline partnership quality. AirPal can use this data to pitch deeper partnerships to other airlines, showing the engagement lift that comes from pre-flight promotion.

**Data you’d need to collect**  
- A rule for telling an actively engaged passenger from one who simply has the app open.
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.

### Active/Passive Engagement × Gate
`active_passive_gate`

**What it measures**  
Shows the active engagement rate by gate assignment — whether remote-gate passengers disengage earlier because they prioritise reaching the gate.

**What you’d see**  
A bar chart with gate on the x-axis and active engagement rate on the y-axis.

**Why it matters**  
Tests whether gate distance overrides the app's reassurance; targets the time-to-gate feature at remote-gate passengers with moderate time remaining (the 'edge' cases).

**Example 1**  
Passengers at gates 1-15: 55% active engagement. Passengers at gates 35-40: 30% active engagement. The remote-gate engagement drop is significant. These passengers disengage from commercial content and switch to pure navigation mode as they prioritise reaching their distant gate. The 25-point engagement gap represents lost commercial opportunity attributable to gate assignment.

**Example 2**  
Active engagement for remote gates varies dramatically by time-to-departure. Passengers at gate 40 with 120+ minutes remaining show 52% active engagement - nearly identical to nearby gates. Those with under 60 minutes show 15%. The gate distance penalty only activates when combined with time pressure. AirPal's time-to-gate feature should be most aggressive for remote-gate passengers with moderate time remaining (60-90 minutes) - these are the passengers on the edge who could go either way.

**Data you’d need to collect**  
- A rule for telling an actively engaged passenger from one who simply has the app open.
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.

### Active/Passive Engagement × POS
`active_passive_pos`

**What it measures**  
Tests whether actively engaged passengers spend more per visit than passive passengers — validating that engagement state predicts spending.

**What you’d see**  
A comparison of transaction rate and average basket for actively engaged against passive passengers.

**Why it matters**  
If active passengers spend more, every passive-to-active conversion has a measurable revenue value — AirPal's core ROI number. Strongest for retail/duty-free, weaker for basic F&B.

**Example 1**  
Active passengers spend a measurably higher amount per zone visit than passive passengers. The spending gap, multiplied by the number of passengers AirPal converts from passive to active daily, gives the daily revenue uplift attributable to engagement. This is AirPal's core ROI number - the euro value of making passengers engage rather than sit passively.

**Example 2**  
Active passengers spend more overall, but the gap varies dramatically by zone. In the food court, active and passive passengers spend similarly (everyone eats regardless of engagement state). In retail zones, active passengers spend 4x more. In duty-free, the gap is even larger. The engagement premium is category-dependent - gamification drives discretionary spending but doesn't meaningfully change necessity spending. AirPal's value proposition is strongest for retail and duty-free concessionaires, less so for basic F&B.

**Data you’d need to collect**  
- A rule for telling an actively engaged passenger from one who simply has the app open.
- Till data from your shops and food outlets. This needs each concessionaire's agreement, and is usually the longest lead time in the programme.

### Active/Passive Engagement × Security
`active_passive_security`

**What it measures**  
Tests whether passengers who experienced long security waits show lower active engagement — whether stress pushes passengers into passive mode.

**What you’d see**  
A line chart with security wait band on the x-axis and active engagement rate on the y-axis.

**Why it matters**  
Directly validates AirPal's core thesis (stress suppresses engagement); measures whether the reassurance feature closes the gap — the most precise measure of AirPal's therapeutic effect.

**Example 1**  
Short-wait passengers: 58% active engagement. Long-wait passengers: 32% active engagement. The 26-point gap quantifies the engagement cost of security stress. At a known revenue-per-active-minute, the commercial team can calculate the euro cost of each minute of security delay in terms of lost active engagement.

**Example 2**  
Active engagement for long-wait passengers recovers over time - but only for passengers who interact with AirPal's reassurance features (time-to-gate display, gate confirmation). Long-wait passengers who received reassurance within 2 minutes of clearing security show 48% active engagement by the 30-minute mark. Those who didn't receive reassurance remain at 30%. The reassurance feature doesn't just inform - it actively heals the engagement damage caused by security stress. This is the most precise measurement of AirPal's therapeutic effect on passenger anxiety.

**Data you’d need to collect**  
- A rule for telling an actively engaged passenger from one who simply has the app open.
- Queue times and processing rates from your security operation.

### Store Entry/Capture Rate × Challenge Completions
`store_challenge`

**What it measures**  
Compares store capture rates between passengers who completed a challenge ending near the store versus organic passers-by — whether gamification drives actual store entry, not just footfall.

**What you’d see**  
A paired bar chart per store comparing capture rate for challenge completers against organic passers-by.

**Why it matters**  
The most commercially meaningful metric for sponsored-challenge pricing (sponsors pay for store entries, not passbys); flags where luxury needs a different challenge design.

**Example 1**  
Challenge-completing passengers who pass a store near the challenge endpoint enter at 15%. Organic passersby enter at 4%. The gamification triples the store's capture rate from challenge-driven traffic. At a known average transaction value, each challenge completion has a calculable value to the concessionaire.

**Example 2**  
A challenge ending near a luxury store drives high capture from challenge participants - but the participants browse and leave without buying. The in-store conversion rate for challenge-driven visitors is much lower than for organic visitors who sought out the store deliberately. The challenge delivers curious browsers, not intentional shoppers. For high-ticket luxury, challenges might need a different design - perhaps ending with a specific product highlight or personal shopper prompt rather than just proximity.

**Data you’d need to collect**  
- The in-app challenges, and a record of which were completed and where.
- Extra beacons at shop entrances, precise enough to tell walking past from going in.

### Store Entry/Capture Rate × Active/Passive Engagement
`store_active_passive`

**What it measures**  
Compares store capture rates between actively engaged and passive passers-by — whether app engagement state predicts store entry.

**What you’d see**  
A paired bar chart per store comparing capture rate for actively engaged against passive passers-by.

**Why it matters**  
Validates the active/passive split as a predictor of real commercial behaviour; proves engaged footfall (not raw footfall) is the true measure of opportunity, though necessity purchases (pharmacy) are engagement-independent.

**Example 1**  
Actively engaged passengers enter stores at 12%. Passive passengers enter at 3%. Active engagement quadruples store capture rates. The commercial team can now segment all traffic analysis by engagement state - raw footfall is misleading; active footfall is the true measure of commercial opportunity.

**Example 2**  
Active engagement increases capture rates for most store categories - but not for convenience stores (newsagent, travel essentials). Convenience store capture rates are identical for active and passive passengers because convenience purchases are need-driven, not engagement-driven. A passenger who needs paracetamol enters the pharmacy regardless of engagement state. The active/passive distinction predicts discretionary shopping behaviour but not necessity shopping. This nuance matters for how the commercial team evaluates different concession categories.

**Data you’d need to collect**  
- A rule for telling an actively engaged passenger from one who simply has the app open.
- Extra beacons at shop entrances, precise enough to tell walking past from going in.

---

## Security's Commercial Impact

_How much is security queuing costing me in lost commercial activity?_

9 capabilities.

### Zone Footfall × Security
`footfall_security`

**What it measures**  
Shows how security queue length and processing time affect the share of passengers reaching downstream commercial zones — what proportion fewer arrive at each zone when security is slow.

**What you’d see**  
A line chart with security wait time on the x-axis and the share of passengers reaching each downstream zone on the y-axis, one line per zone.

**Why it matters**  
Calculates the footfall cost of security bottlenecks per zone; a revenue-protection argument to operations for adding security lanes or adjusting staffing.

**Example 1**  
On days when security processing averages 8 minutes, a post-security zone receives its usual share of passengers. When security averages 20 minutes, that share falls by about a third. The shortfall carries a calculable revenue cost at the zone's conversion rate. The commercial team can show operations what each extra minute of delay costs in lost commercial footfall.

**Example 2**  
Security delays don't reduce footfall in the nearest commercial zone, passengers still walk through it. But they reduce footfall in zones further from security because passengers skip the distant zones and head straight to their gate. The security bottleneck doesn't suppress total commercial exposure; it compresses the radius of commercial engagement. Zones close to security are protected; distant zones absorb all the loss.

**Data you’d need to collect**  
- Queue times and processing rates from your security operation.
- Knowing which zone each app user is in, so visits to an area can be measured.

### Zone Dwell Time × Security
`dwell_security`

**What it measures**  
Correlates security wait times with subsequent commercial zone dwell — the dwell reduction after a long security experience versus a short one.

**What you’d see**  
A line chart with security wait band on the x-axis and median subsequent commercial-zone dwell on the y-axis.

**Why it matters**  
Quantifies the 'security queue tax' on commercial dwell, turning security staffing from an operational-cost discussion into a revenue-protection one.

**Example 1**  
Passengers who cleared security in 5 minutes dwell an average of 11 minutes in commercial zones. Passengers who waited 25 minutes dwell 4 minutes. The 7-minute dwell gap, multiplied by revenue-per-minute, gives the commercial team a euro value for the security queue tax.

**Example 2**  
The dwell penalty after a long security wait recovers over time - passengers who clear a 25-minute queue and have 90+ minutes until boarding eventually recover their dwell behaviour. But passengers with under 60 minutes never recover. The security tax isn't uniform, it interacts with time-to-departure. The same security delay is commercially catastrophic for tight-connection passengers but recoverable for early arrivals.

**Data you’d need to collect**  
- Queue times and processing rates from your security operation.
- Knowing how long each app user stays in a zone.

### App Search Queries × Security
`search_security`

**What it measures**  
Tests whether passengers who experienced long security waits search for different things than those who cleared quickly — whether stress changes intent.

**What you’d see**  
A comparison table of the search-category mix for passengers who cleared security quickly against those who waited, showing which categories shift.

**Why it matters**  
Could let AirPal adapt recommendations to inferred security experience (comfort items for stressed passengers vs exploration for relaxed ones). Actionability limited.

**Example 1**  
Short-wait passengers' top searches: "duty-free," "shops," "restaurants." Long-wait passengers' top searches: "coffee," "seating," "gate." The stress of a long security wait shifts intent from exploration to comfort and urgency. AirPal could detect the shift and serve comfort-oriented recommendations to stressed passengers rather than pushing exploration challenges.

**Example 2**  
Long-wait passengers search for "time to gate" at 5x the rate of short-wait passengers. They're anxious about whether they've missed their flight. AirPal's time-to-gate reassurance feature is most valuable precisely for these passengers - and the search data proves it. If the app proactively shows time-to-gate information immediately after a detected long security experience (inferred from timing), it addresses the anxiety before the passenger even searches.

**Data you’d need to collect**  
- What passengers type into the app's search.
- Queue times and processing rates from your security operation.

### Challenge Completions × Security
`challenge_security`

**What it measures**  
Tests whether passengers who experienced long security waits complete challenges at lower rates — whether operational stress suppresses gamification engagement.

**What you’d see**  
A line chart with security wait band on the x-axis and challenge completion rate on the y-axis.

**Why it matters**  
Strengthens the commercial argument for security improvements and informs whether the app should detect post-security stress and offer a calming first challenge.

**Example 1**  
Passengers who cleared security in under 10 minutes complete their first challenge at 32%. Passengers who waited over 25 minutes complete at 14%. The 18-point engagement gap is directly caused by security stress. The commercial team can calculate the revenue cost: fewer challenge completions means fewer zone visits means less spending, all traceable to security delay.

**Example 2**  
Long-wait passengers who receive AirPal's time-to-gate reassurance within 60 seconds of clearing security recover to 26% challenge completion - nearly closing the gap with short-wait passengers. Long-wait passengers who don't receive the reassurance (app wasn't open, notification missed) stay at 14%. The reassurance feature doesn't just inform passengers; it actively counteracts the psychological damage of the security experience. This is the strongest possible proof that AirPal's anxiety-reduction mechanism works as designed.

**Data you’d need to collect**  
- The in-app challenges, and a record of which were completed and where.
- Queue times and processing rates from your security operation.

### Traffic Heatmap × Security
`traffic_heatmap_security`

**What it measures**  
Shows how security bottlenecks alter passenger flow patterns — when queues are long, passengers rush directly to gates rather than browsing.

**What you’d see**  
Paired floor-plan heatmaps comparing walking patterns during long-queue and short-queue periods.

**Why it matters**  
A visual tool; can surface micro-behaviours (e.g. passengers clustering post-security) that suggest a grab-and-go opportunity.

**Example 1**  
The heatmap on a day with short security queues shows distributed traffic through the retail zone. On a day with long queues, traffic concentrates in the direct-to-gate corridor. The visual difference is striking but the same insight is quantified more precisely by Security × Zone Footfall.

**Example 2**  
Security delays cause an unexpected heatmap pattern - instead of passengers rushing to gates, they cluster in the area immediately post-security (decompressing, checking phones, reorienting). The "rush to gate" assumption is wrong for many passengers; they freeze briefly after a stressful experience. This micro-behaviour is visible on a heatmap but not captured by zone-level footfall numbers, suggesting a commercial opportunity (coffee/grab-and-go) right at the post-security exit.

**Data you’d need to collect**  
- Queue times and processing rates from your security operation.
- Enough position readings across the floor plan to shade a map by how busy each area is.

### Dwell Heatmap × Security
`dwell_heatmap_security`

**What it measures**  
Filters the dwell heatmap by security wait experience — comparing dwell patterns of passengers who cleared quickly versus those who waited.

**What you’d see**  
Paired floor-plan dwell heatmaps for passengers who cleared security quickly against those who waited.

**Why it matters**  
A compelling presentation visual for the commercial cost of security inefficiency; can reveal that stress redistributes dwell toward comfort concessions (coffee) rather than retail.

**Example 1**  
Side-by-side dwell heatmaps: short-wait passengers show warm colours across multiple commercial zones; long-wait passengers show cold everywhere except the gate holdroom area. The visual contrast makes the argument instantly - security delays push dwell away from commercial areas and into gate waiting.

**Example 2**  
Long-wait passengers show unexpected dwell in the post-security food court - not because they're relaxed and browsing, but because they're stress-eating or grabbing a coffee to recover. The dwell exists but the quality is different. The food court benefits from security stress while retail zones suffer. This creates a nuanced argument - security delays don't uniformly destroy commercial value; they redistribute it toward comfort-oriented concessions.

**Data you’d need to collect**  
- Queue times and processing rates from your security operation.
- Enough position readings to shade a map by how long people linger in each area.

### Commerce Interactions × Security
`commerce_security`

**What it measures**  
Tests whether passengers who experienced long security waits engage less with commerce features — whether stress suppresses digital commercial browsing.

**What you’d see**  
A line chart with security wait band on the x-axis and commerce engagement rate on the y-axis.

**Why it matters**  
Adds a dimension to the security-tax argument; informs intervention timing (pushing commerce immediately post-security is counterproductive; waiting ~15-20 min works).

**Example 1**  
Short-wait passengers browse an average of 3 commerce listings. Long-wait passengers browse 0.8 listings. Security stress suppresses digital browsing by 73%. The passengers aren't just walking past stores - they're not even looking at their phones for shopping. The security experience has shut down commercial receptivity entirely.

**Example 2**  
Long-wait passengers show low commerce browsing immediately post-security but recover to normal levels after 20 minutes. The stress effect on digital engagement is temporary. If AirPal can keep stressed passengers engaged through the recovery period (with calming content, time reassurance, or a simple first challenge), the commerce engagement window reopens. The intervention timing matters - pushing commerce at a stressed passenger immediately post-security is counterproductive; waiting 15-20 minutes is effective.

**Data you’d need to collect**  
- Taps on menus, listings and ordering links in the app.
- Queue times and processing rates from your security operation.

### Pathway Flow × Security
`pathway_security`

**What it measures**  
Shows how security wait times change passenger routes — whether long-wait passengers take shortcuts that bypass commercial areas.

**What you’d see**  
Paired route diagrams comparing dominant paths during long-queue and short-queue periods, highlighting bypass corridors.

**Why it matters**  
Identifies whether security stress causes active avoidance of the commercial zone; may point to the time-to-gate display rather than signage as the real lever.

**Example 1**  
At the post-security junction, 70% of short-wait passengers take the route through the retail zone. After a 20+ minute wait, only 35% take the retail route - the majority take the shortcut. The commercial team can calculate the footfall lost to the shortcut and propose interventions at the junction point.

**Example 2**  
The data shows that route choice after security doesn't correlate with wait time - it correlates with time-to-departure. Passengers with over 90 minutes regardless of security experience take the retail route; passengers with under 60 minutes take the shortcut regardless of how fast security was. The security wait isn't directly causing the bypass behaviour - it's the remaining time budget that matters. The intervention should target the time-to-gate display (AirPal's core feature) rather than post-security signage.

**Data you’d need to collect**  
- Queue times and processing rates from your security operation.
- Closely spaced beacons, so the route someone walked can be reconstructed rather than just the zones they visited.

### Store Entry/Capture Rate × Security
`store_security`

**What it measures**  
Shows how security wait times affect individual store capture rates — whether long-wait passengers skip stores even when they walk past them.

**What you’d see**  
A line chart with security wait band on the x-axis and store capture rate on the y-axis.

**Why it matters**  
Can reveal which concession types (e.g. comfort/coffee) actually benefit from security stress while discretionary retail suffers, informing what to place nearest the security exit.

**Example 1**  
A store near the post-security area shows 9% capture rate from passengers who waited under 10 minutes but only 3% from those who waited over 20 minutes. The same passengers walk past the same store, but the stressed ones don't stop. The security experience has suppressed their willingness to engage with retail.

**Example 2**  
One store category defies the pattern - the coffee shop near post-security actually shows higher capture rates from long-wait passengers. Stressed passengers seek comfort purchases. The security tax suppresses discretionary retail but boosts comfort retail. This nuance could inform which types of concessions should be placed nearest to the security exit.

**Data you’d need to collect**  
- Queue times and processing rates from your security operation.
- Extra beacons at shop entrances, precise enough to tell walking past from going in.

---

## Demand, Timing & Planning

_When do passengers want things, what can they not find, and how do I time staffing and promotions and spot latent demand for new concessions?_

14 capabilities.

### Zone Dwell Time × Flight (FIDS)
`dwell_flight`

**What it measures**  
Shows how long passengers on different flight types (long-haul, short-haul, domestic) linger in each commercial zone.

**What you’d see**  
A grouped bar chart with commercial zone on the x-axis and median dwell minutes on the y-axis, one bar per flight type.

**Why it matters**  
Aligns retail offers and promotional scheduling to the segments that actually dwell (e.g. target long-haul departure windows if they dwell longest).

**Example 1**  
Long-haul passengers departing to the US dwell an average of 14 minutes in the duty-free zone, while short-haul domestic passengers dwell 3 minutes. The commercial team schedules high-value duty-free promotions (tastings, gift-with-purchase) during long-haul departure windows and scales down staffing during domestic-heavy periods.

**Example 2**  
A food court zone shows identical average dwell times across all flight types 9 minutes. But when segmented further, long-haul passengers dwell 9 minutes because they're eating a full meal, while short-haul passengers dwell 9 minutes because they're sitting and waiting with no intention to buy. The same number masks completely different commercial realities. The active/passive engagement split (from Matrix 2) is needed to distinguish these.

**Data you’d need to collect**  
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.
- Knowing how long each app user stays in a zone.

### App Search Queries × Flight (FIDS)
`search_flight`

**What it measures**  
Correlates what passengers search for with their flight type — search-intent patterns by route type, airline, and destination.

**What you’d see**  
A ranked table of search categories per flight type, showing each category's share of searches by route type, airline and destination.

**Why it matters**  
Discovers which passenger segments want which products; informs tenant mix near specific departure areas and digital-signage targeting by departing flight type.

**Example 1**  
Passengers on Gulf-bound flights disproportionately search for "perfume" and "whisky." Passengers on US-bound flights search for "food" and "lounge." The commercial team aligns duty-free merchandising to the flight schedule - when three Gulf flights depart between 8-10pm, the duty-free zone should be stocked and staffed for fragrance and spirits, not electronics.

**Example 2**  
Passengers on a specific budget airline consistently search for "currency exchange" at rates three times higher than other airlines' passengers. Investigation reveals this airline serves a destination where card payments are uncommon, so passengers need local currency. No currency exchange exists near that airline's gates. The commercial team has evidence to place a bureau de change or ATM near those gates - a concession recruitment decision driven entirely by search intent data segmented by flight.

**Data you’d need to collect**  
- What passengers type into the app's search.
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.

### App Search Queries × Gate
`search_gate`

**What it measures**  
Shows what passengers search for based on their gate assignment — whether remote-gate passengers search differently than nearby-gate passengers.

**What you’d see**  
A ranked table of search categories per gate area, highlighting categories that over-index at remote gates.

**Why it matters**  
Quantifies unmet demand at underserved gate areas (e.g. remote-gate passengers searching for 'coffee'), justifying grab-and-go outlets or satellite pickup points.

**Example 1**  
Passengers assigned to gates 35-40 (remote, no nearby concessions) search for "coffee" and "food" at twice the rate of passengers at gates 1-15 (surrounded by F&B options). The searches quantify the unmet demand at remote gates. The commercial team uses the search volume to justify placing a grab-and-go outlet near gates 35-40.

**Example 2**  
Passengers at gates near the duty-free zone rarely search for "duty-free" - they can see it. Passengers at remote gates search for "duty-free" frequently but few visit because it's too far. The search data reveals that duty-free demand exists across the terminal but the physical location only captures passengers at nearby gates. A satellite duty-free pickup point near remote gates (order in-app, collect near gate) could capture this demand without requiring passengers to detour.

**Data you’d need to collect**  
- What passengers type into the app's search.
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.

### Dwell Heatmap × Flight (FIDS)
`dwell_heatmap_flight`

**What it measures**  
Overlays dwell intensity on the terminal floor plan filtered by flight type — where passengers lingered, broken down by which flights produced that dwell.

**What you’d see**  
A floor-plan heatmap shaded by dwell intensity, filterable by flight type.

**Why it matters**  
Identifies which flight types drive dwell in which zones; informs promotional and staffing alignment to the departing flight mix and flags schedule-vulnerable zones.

**Example 1**  
The dwell heatmap filtered to long-haul flights shows intense dwell in the luxury retail zone between 7-10pm. Filtered to short-haul, the same zone shows almost no dwell. The commercial team knows the luxury zone is entirely dependent on the evening long-haul wave and should not be staffed or stocked for daytime short-haul traffic.

**Example 2**  
A zone shows moderate dwell across all flight types on the unfiltered heatmap. When filtered, it turns out long-haul passengers dwell near the shop entrances (browsing) while short-haul passengers dwell at the seating area in the same zone (waiting). The dwell is in the same zone but in commercially different micro-locations - one group is accessible to retail, the other isn't.

**Data you’d need to collect**  
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.
- Enough position readings to shade a map by how long people linger in each area.

### Dwell Heatmap × App Search Queries
`dwell_heatmap_search`

**What it measures**  
Filters the dwell heatmap to show only dwell from passengers who searched for a specific category — where intent-bearing passengers stop and linger.

**What you’d see**  
A floor-plan dwell heatmap filtered to passengers who searched for a chosen category.

**Why it matters**  
Reveals mismatches — high dwell where a searched-for category doesn't exist signals unmet demand (e.g. passengers sitting on the floor near power outlets = need for charging stations).

**Example 1**  
Passengers searching for "shopping" cluster and linger in the main retail hall. Passengers searching for "food" cluster in the food court. Search intent predicts physical behaviour - confirming that AirPal's search data is a reliable signal of where passengers will go and how long they'll stay.

**Example 2**  
Passengers searching for "charging station" show high dwell in a zone near gates 20-25 - but there's no charging station there. They're sitting on the floor near a visible power outlet. The dwell heatmap reveals both the demand (passengers need charging) and the improvised solution (floor sitting near outlets). The commercial team has evidence to install a proper charging station in that location - and potentially a retail or F&B offering alongside it to monetise the captive audience.

**Data you’d need to collect**  
- What passengers type into the app's search.
- Enough position readings to shade a map by how long people linger in each area.

### Peak/Off-Peak × Flight (FIDS)
`peak_flight`

**What it measures**  
Connects each zone's temporal traffic and dwell patterns to the flight schedule that produced them — explaining why a zone peaks at a given hour.

**What you’d see**  
A time-of-day line chart of zone traffic and dwell with the departure schedule overlaid, so each peak can be traced to the flights that caused it.

**Why it matters**  
Predicts future peak/off-peak patterns from the published schedule; enables proactive staffing, promotional calendars, and concessionaire briefings before schedule changes take effect.

**Example 1**  
Zone B peaks every day at 10am. The flight-linked data shows this corresponds to three long-haul departures between 11:30am-12:30pm - passengers arriving 90 minutes early create the peak. When the summer schedule drops one of those flights, the commercial team can tell Zone B's concessionaires in advance to reduce morning staffing.

**Example 2**  
A zone shows two daily peaks of roughly equal size - 10am and 4pm. The flight data reveals the 10am peak is driven by high-spending long-haul passengers while the 4pm peak is driven by short-haul commuters who rarely shop. The two peaks have equal headcount but vastly different commercial value. Without flight context, the commercial team would treat them identically.

**Data you’d need to collect**  
- The passenger's flight, captured when they scan their boarding pass or add the flight in the app.
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.
- Position readings time-stamped consistently, so activity can be broken down by hour of day.

### Peak/Off-Peak × Gate
`peak_gate`

**What it measures**  
Shows how gate utilisation patterns affect commercial zone traffic at different times.

**What you’d see**  
A time-of-day line chart of commercial zone traffic with gate utilisation overlaid.

**Why it matters**  
Limited independent value — the flight schedule drives the gate which drives the pattern.

**Example 1**  
Gates 1-10 are primarily used for morning departures, creating a 7-9am peak in nearby commercial zones. Gates 30-40 serve afternoon flights, creating a 2-4pm peak in their corridor. This is descriptively accurate but the same insight is available from Flight × Peak/Off-Peak without the gate intermediary.

**Example 2**  
A gate cluster that normally serves morning flights is temporarily reassigned to afternoon flights due to construction. The nearby commercial zone's peak shifts from morning to afternoon. This is observable, but the flight schedule change that caused it is the real insight - the gate is just the mechanism. Tracking the flight schedule directly would have predicted this without needing gate-level temporal data.

**Data you’d need to collect**  
- Live flight and gate information. AirPal brings this itself; your own flight system can be connected later for sharper gate-change and timing accuracy.
- Position readings time-stamped consistently, so activity can be broken down by hour of day.

### Peak/Off-Peak × POS
`peak_pos`

**What it measures**  
Correlates zone-level revenue with time-of-day traffic — revenue per hour per zone and which time windows are most commercially productive.

**What you’d see**  
A time-of-day line chart of revenue per hour per zone, with the most productive windows ranked.

**Why it matters**  
Calculates the revenue cost of off-peak periods, finds windows where traffic is high but spending is low, and schedules promotions into the highest-value windows.

**Example 1**  
A food court zone shows steady footfall from 11am-8pm but revenue spikes at 12-2pm and 6-8pm (mealtimes) with low spending between. The concessionaire learns that afternoon footfall is passengers sitting and using WiFi, not eating. Staffing should follow the revenue curve, not the footfall curve.

**Example 2**  
A retail zone shows its highest revenue during an off-peak traffic period - late evening when footfall drops 60%. The remaining passengers are almost entirely long-haul leisure travellers with time and spending intent. The zone's revenue-per-visitor during this "quiet" period is five times higher than during the busy morning. Cutting evening operating hours to save costs would destroy the zone's most profitable window.

**Data you’d need to collect**  
- Till data from your shops and food outlets. This needs each concessionaire's agreement, and is usually the longest lead time in the programme.
- Position readings time-stamped consistently, so activity can be broken down by hour of day.

### Peak/Off-Peak × Security
`peak_security`

**What it measures**  
Correlates security processing patterns with commercial zone activity over time — how throughput fluctuations create downstream waves of suppression or activation.

**What you’d see**  
A time-of-day line chart pairing security throughput with downstream commercial activity, showing the lag between them.

**Why it matters**  
Identifies time windows where security bottlenecks regularly suppress commercial activity, so promotions can be scheduled outside them.

**Example 1**  
Security processing slows every day between 6-8am (morning rush) and 4-6pm (evening wave). Commercial zone activity dips during and immediately after these windows. The pattern is predictable and the commercial team can schedule promotions outside these suppressed windows rather than trying to change security staffing.

**Example 2**  
A security checkpoint closes at 9pm, but the last passengers through still have 90 minutes of airside time. The commercial zone shows a post-9pm activity spike from these last-through passengers who cleared security quickly (no queue at closing time) and have time to browse. The "closing time" actually creates a commercial micro-opportunity that the commercial team could extend concession operating hours to capture.

**Data you’d need to collect**  
- Queue times and processing rates from your security operation.
- Position readings time-stamped consistently, so activity can be broken down by hour of day.

### Peak/Off-Peak × App Search Queries
`peak_search`

**What it measures**  
Shows when passengers search for specific categories throughout the day — the temporal pattern of demand for food, shopping, lounges, etc.

**What you’d see**  
A time-of-day line chart of each category's share of search volume.

**Why it matters**  
Demand-side timing data no sensor can provide (when passengers want something, not just when they're near it); aligns promotions and staffing to demand curves and reveals monetisable dead windows.

**Example 1**  
Searches for "food" spike at 11:30am-1pm and 5:30-7pm. Searches for "duty-free" peak 60-90 minutes before long-haul departures. The commercial team schedules F&B promotions and staffing to the food demand curve and aligns duty-free staff presence with the pre-departure search window.

**Example 2**  
Searches for "quiet area" and "seating" spike at 2-4pm - an afternoon lull when passengers aren't shopping or eating but need somewhere comfortable to wait. No concession currently targets this window because there's no spending intent. But the search data reveals a captive audience that could be served by a pay-per-use lounge, a massage chair concession, or a sponsored rest zone - monetising a time window that currently generates zero revenue.

**Data you’d need to collect**  
- What passengers type into the app's search.
- Position readings time-stamped consistently, so activity can be broken down by hour of day.

### Peak/Off-Peak × Challenge Completions
`peak_challenge`

**What it measures**  
Shows when challenge completion rates peak and trough throughout the day.

**What you’d see**  
A time-of-day line chart of challenge completion rate.

**Why it matters**  
Deploy challenges and push notifications during high-engagement windows; offer sponsored buyers premium time slots (a daypart pricing model). Can also reveal day-of-week mood effects.

**Example 1**  
Challenge completions peak between 10am-12pm and 3-5pm, with a deep trough from 12-2pm (passengers are eating) and a drop-off after 7pm (evening fatigue). AirPal schedules sponsored challenge launches at 10am and 3pm for maximum engagement and offers these as premium time slots.

**Example 2**  
Challenge completion rates are low on Monday mornings but high on Friday afternoons - even when passenger volumes and flight types are similar. The difference is passenger mood: Monday morning business travellers aren't receptive to gamification; Friday afternoon leisure travellers are. AirPal needs to vary its engagement approach by day-of-week, not just time-of-day. Monday mornings might need utility-focused features (fast navigation, lounge access) rather than playful challenges.

**Data you’d need to collect**  
- The in-app challenges, and a record of which were completed and where.
- Position readings time-stamped consistently, so activity can be broken down by hour of day.

### Peak/Off-Peak × Navigation Requests
`peak_navigation`

**What it measures**  
Shows when navigation usage peaks throughout the day — when passengers most need wayfinding.

**What you’d see**  
A time-of-day line chart of navigation request rate.

**Why it matters**  
Informs when the app is most critical; can detect disruption-driven spikes (short-notice gate changes) and proactively push re-navigation via FIDS.

**Example 1**  
Navigation requests spike immediately after the morning security rush (8-9am) and again at 4-5pm. Passengers are most disoriented after clearing security and entering the airside area. AirPal's wayfinding is most valuable in these post-security windows - this could inform when to surface navigation prompts proactively.

**Example 2**  
Navigation requests spike sharply at 6:15pm every Tuesday and Thursday. Investigation reveals these are the times when a major airline's gates are frequently changed at short notice, triggering passengers to re-navigate. The spike isn't about wayfinding need - it's about flight disruption. AirPal could proactively push re-navigation when it detects a gate change via FIDS, rather than waiting for confused passengers to request it.

**Data you’d need to collect**  
- Requests for directions in the app, and whether the passenger arrived.
- Position readings time-stamped consistently, so activity can be broken down by hour of day.

### Peak/Off-Peak × Commerce Interaction
`peak_commerce`

**What it measures**  
Shows when commerce feature usage peaks throughout the day — when passengers are most receptive to digital commerce.

**What you’d see**  
A time-of-day line chart of commerce engagement rate.

**Why it matters**  
Times push notifications and featured promotions to demand peaks; can reveal that extending concession hours slightly would sustain existing digital demand.

**Example 1**  
Commerce browsing for F&B peaks at 11am-1pm and 5-7pm (mealtimes). Retail browsing peaks at 2-4pm (the post-lunch, pre-evening browsing window). The commercial team schedules F&B push notifications for 10:30am and 4:30pm - just before the demand peaks - to capture passengers before they make a decision independently.

**Example 2**  
Commerce feature usage drops to near zero after 8pm despite steady passenger volumes. Investigation reveals the concessions themselves start closing at 8pm, and the app's commerce listings show "closing soon" or reduced menus. The digital engagement drops because the physical offering drops. This reveals an opportunity: if concessionaires extended hours by even 30 minutes, the digital demand might sustain - the passengers are still there and still browsing at 7:45pm.

**Data you’d need to collect**  
- Taps on menus, listings and ordering links in the app.
- Position readings time-stamped consistently, so activity can be broken down by hour of day.

### Peak/Off-Peak × Active/Passive Engagement
`peak_active_passive`

**What it measures**  
Shows the active engagement rate by time of day — when passengers are most and least receptive to app-driven engagement.

**What you’d see**  
A time-of-day line chart of the active engagement rate.

**Why it matters**  
Optimises content delivery to high-engagement windows; can surface repeating micro-patterns (e.g. a daily pre-boarding dip) that a 'while you wait' micro-challenge could capture.

**Example 1**  
Active engagement is 60% during mid-morning, drops to 30% during the lunch hour (passengers are eating, not using the app), and recovers to 55% in the afternoon. AirPal schedules challenge launches and push notifications for mid-morning and afternoon, and avoids the lunch dip. Concessionaires are told that morning and afternoon are the prime windows for digitally-driven traffic.

**Example 2**  
Active engagement drops every day at exactly 3:15pm for 20 minutes, then recovers. The cause: a popular airline's flight boards at 3:30pm, and the 15-minute pre-boarding window turns active users into passive gate-waiters. This micro-pattern repeats daily. AirPal could deploy a "while you wait" micro-challenge specifically for this 3:15pm window - a quick game that keeps passengers engaged during the boarding queue rather than losing them to passive mode.

**Data you’d need to collect**  
- A rule for telling an actively engaged passenger from one who simply has the app open.
- Position readings time-stamped consistently, so activity can be broken down by hour of day.
