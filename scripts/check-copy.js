/**
 * Copy standards check for data/matrix.json.
 *
 * Run with `npm run check:copy`. Separate from `check:data`, which guards
 * structure. This one guards WORDING, against the standards agreed in
 * docs/copy-review-brief.md. Rule ids match that brief, so a failure here can be
 * handed straight to a reviewer.
 *
 * Expect failures until the copy review has been applied — the output is the
 * worklist. Once clean, it keeps the standards from rotting.
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const { cells } = JSON.parse(
  fs.readFileSync(path.join(ROOT, "data/matrix.json"), "utf8")
);

/** rule id -> { desc, hits: [{id, field, detail}] } */
const violations = new Map();
function flag(rule, desc, id, field, detail) {
  if (!violations.has(rule)) violations.set(rule, { desc, hits: [] });
  violations.get(rule).hits.push({ id, field, detail });
}

const words = (s) => s.trim().split(/\s+/).filter(Boolean).length;
const sentences = (s) => s.split(/(?<=[.!?])\s+/).filter((x) => x.trim());

// Field -> word cap (rules D1-D4).
// Calibrated against the current corpus so a failure means "genuinely too long",
// not "a word or two over". At 60 the example cap flagged 77 of 166; at 70 it
// flags the 31 that are actually bloated.
const CAPS = {
  what_it_is: 25,
  output_form: 25,
  decision_enabled: 35,
  example: 70,
};

const BANNED = [
  "saas",
  "passby",
  "organic",
  "uplift",
  "mag",
  "fids",
  "attribution",
];
const FLOWERY = [
  "unlock",
  "powerful",
  "seamless",
  "revolutionise",
  "revolutionize",
  "game-changing",
  "leverage",
  "robust",
];

// A1 — absolute passenger/visitor head counts. AirPal measures a panel of app
// users, so a raw count of people misstates what the platform can produce. This
// is the rule that protects the panel constraint, which is the tool's central
// honesty claim.
//
// The lookbehind excludes a number that closes a range: "gates 30-40 passengers"
// names a gate, not a head count, and matched here before it was added.
//
// The {0,2} allows words between the number and the noun. Without it the rule
// required the noun to follow the digits immediately, so "8,000 visitors" was
// caught but "8,000 daily visitors" was not — and the second form is what the
// corpus actually contained. The rule reported zero violations while a
// fabricated head count sat in a worked example on the live site.
const HEADCOUNT =
  /(?<![-–\d])\b\d{2,}(?:,\d{3})*\s+(?:[a-z][a-z-]*\s+){0,2}(?:passengers?|visitors?|people|travellers?)\b/i;

for (const c of cells) {
  const fields = [
    ["what_it_is", c.what_it_is],
    ["output_form", c.output_form],
    ["decision_enabled", c.decision_enabled],
    ...c.examples.map((e, i) => [`examples[${i}]`, e]),
  ];

  for (const [field, text] of fields) {
    const lower = text.toLowerCase();
    const cap = field.startsWith("examples") ? CAPS.example : CAPS[field];

    // D1-D4 word caps
    if (cap && words(text) > cap) {
      flag("D", `field over its word cap`, c.id, field, `${words(text)} > ${cap}`);
    }

    // B2 sentence length
    for (const s of sentences(text)) {
      if (words(s) > 25) {
        flag("B2", "sentence over 25 words", c.id, field, `${words(s)} words`);
        break;
      }
    }

    // B3 one idea per sentence. A single em dash reads fine and is the house
    // style — 80 of the fields use one. Stacking two in a sentence, or reaching
    // for a semicolon, is where a sentence stops being simple.
    if (text.includes(";")) {
      flag("B3", "semicolon or 2+ em dashes", c.id, field, "semicolon");
    }
    if ((text.match(/—/g) || []).length > 1) {
      flag("B3", "semicolon or 2+ em dashes", c.id, field, "2+ em dashes");
    }

    // B4 flowery / salesy
    for (const w of FLOWERY) {
      if (lower.includes(w)) flag("B4", "flowery or salesy word", c.id, field, w);
    }

    // A1 absolute head counts
    const m = text.match(HEADCOUNT);
    if (m) flag("A1", "absolute passenger head count", c.id, field, m[0]);

    // C1 third person only
    if (/\byou\b|\byour\b/i.test(text)) {
      flag("C1", "second person", c.id, field, "you / your");
    }

    // C4 one word per concept
    if (lower.includes("concessionaire")) {
      flag("C4", 'use "tenant", not "concessionaire"', c.id, field, "concessionaire");
    }

    // C6 banned vocabulary
    for (const w of BANNED) {
      const re = new RegExp(`\\b${w}\\b`, "i");
      if (re.test(text)) flag("C6", "banned term", c.id, field, w);
    }
  }
}

// --- Report -----------------------------------------------------------------
const order = ["A1", "B2", "B3", "B4", "C1", "C4", "C6", "D"];
let total = 0;

console.log("\nCopy standards — data/matrix.json");
console.log("Rules are defined in docs/copy-review-brief.md\n");

for (const rule of order) {
  const v = violations.get(rule);
  if (!v) continue;
  const ids = new Set(v.hits.map((h) => h.id));
  total += v.hits.length;
  console.log(
    `${rule.padEnd(3)} ${v.desc.padEnd(34)} ${String(v.hits.length).padStart(4)} hits across ${ids.size} capabilities`
  );
  for (const h of v.hits.slice(0, 3)) {
    console.log(`      e.g. ${h.id} · ${h.field} · ${h.detail}`);
  }
  if (v.hits.length > 3) console.log(`      …and ${v.hits.length - 3} more`);
}

console.log(`\n${cells.length} capabilities checked, ${total} issues.\n`);

if (total > 0) {
  console.log(
    "Expected until the copy review lands. Feed docs/capability-copy.md through\ndocs/copy-review-brief.md, apply the rewrites, then re-run.\n"
  );
  process.exit(1);
}
console.log("All copy standards met.\n");
