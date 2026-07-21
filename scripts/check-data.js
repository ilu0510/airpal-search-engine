/**
 * Consistency check for data/matrix.json — the single source of truth.
 *
 * Run with `npm run check:data`. Exits non-zero on any failure, so it is safe to
 * put in front of a deploy.
 *
 * It guards the invariants that the app relies on but TypeScript cannot see,
 * because they live inside JSON: that every referenced id resolves, that every
 * dependency string is classified and translated, and — most importantly — that
 * no analyst-only metadata has crept back into the file that ships to the
 * browser.
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const matrix = JSON.parse(
  fs.readFileSync(path.join(ROOT, "data/matrix.json"), "utf8")
);

const failures = [];
const notes = [];

function check(condition, message) {
  if (!condition) failures.push(message);
}

const { meta, cells, explainers, playbooks } = matrix;
const cellIds = new Set(cells.map((c) => c.id));
const themeIds = new Set(meta.outcome_themes.map((t) => t.id));

// --- Cells -----------------------------------------------------------------
check(cells.length > 0, "matrix.json has no cells");

for (const c of cells) {
  check(
    typeof c.output_form === "string" && c.output_form.length > 20,
    `${c.id}: missing or too-short output_form`
  );
  check(themeIds.has(c.theme), `${c.id}: unknown theme "${c.theme}"`);
  check(
    Array.isArray(c.examples) &&
      c.examples.length === 2 &&
      c.examples.every((e) => typeof e === "string" && e.length > 40),
    `${c.id}: needs exactly 2 worked examples`
  );
  check(
    Array.isArray(c.dependencies) && c.dependencies.length > 0,
    `${c.id}: no dependencies`
  );
  // Internal analyst metadata must live in data/internal-notes.json, which
  // nothing under app/ imports. matrix.json reaches the browser.
  check(!("difficulty" in c), `${c.id}: internal field "difficulty" is back in matrix.json`);
  check(!("note" in c), `${c.id}: internal field "note" is back in matrix.json`);
}

// --- Dependency vocabulary --------------------------------------------------
const used = new Set(cells.flatMap((c) => c.dependencies));
for (const dep of used) {
  check(
    meta.dependency_requirements[dep] !== undefined,
    `dependency has no requirement class: "${dep}"`
  );
  check(
    meta.dependency_plain_language[dep] !== undefined,
    `dependency has no plain-language rewrite: "${dep}"`
  );
}
for (const dep of meta.canonical_dependencies) {
  if (!used.has(dep)) notes.push(`canonical dependency is unused: "${dep}"`);
}

const validClasses = new Set(meta.requirement_classes.map((r) => r.id));
for (const [dep, cls] of Object.entries(meta.dependency_requirements)) {
  check(validClasses.has(cls), `"${dep}" maps to unknown requirement class "${cls}"`);
}

// --- Readiness tiers --------------------------------------------------------
const tierOf = (c) => {
  const classes = new Set(c.dependencies.map((d) => meta.dependency_requirements[d]));
  const b = classes.has("beacons");
  const f = classes.has("feed");
  return b && f ? "beacons+feed" : b ? "beacons" : f ? "feed" : "app";
};
const tiers = {};
for (const c of cells) tiers[tierOf(c)] = (tiers[tierOf(c)] || 0) + 1;
const tierTotal = Object.values(tiers).reduce((a, b) => a + b, 0);
check(
  tierTotal === cells.length,
  `readiness tiers cover ${tierTotal} cells but there are ${cells.length}`
);

// --- Explainers -------------------------------------------------------------
check(explainers.length > 0, "no explainers authored");
for (const e of explainers) {
  check(e.body.length > 200, `explainer ${e.id}: body is suspiciously short`);
  check(
    Array.isArray(e.question_forms) && e.question_forms.length >= 3,
    `explainer ${e.id}: needs at least 3 question_forms so the model can match it`
  );
  for (const id of e.related_capabilities) {
    check(cellIds.has(id), `explainer ${e.id}: unknown capability "${id}"`);
  }
}

// --- Playbooks --------------------------------------------------------------
check(playbooks.length > 0, "no playbooks authored");
for (const p of playbooks) {
  check(themeIds.has(p.theme), `playbook ${p.id}: unknown theme "${p.theme}"`);
  check(p.steps.length >= 2, `playbook ${p.id}: a playbook needs at least 2 steps`);
  for (const s of p.steps) {
    check(
      cellIds.has(s.capability_id),
      `playbook ${p.id}: unknown capability "${s.capability_id}"`
    );
    check(
      typeof s.why === "string" && s.why.length > 20,
      `playbook ${p.id}: step ${s.capability_id} has no rationale`
    );
  }
}

// --- Nothing unfinished may ship -------------------------------------------
const raw = JSON.stringify(matrix);
check(
  !raw.includes("TO CONFIRM"),
  "matrix.json contains a 'TO CONFIRM' placeholder — it would ship to the browser. Move it to data/internal-notes.json."
);

// --- Report -----------------------------------------------------------------
console.log(`capabilities        ${cells.length}`);
console.log(`explainers          ${explainers.length}`);
console.log(`playbooks           ${playbooks.length}`);
console.log(
  `readiness tiers     ${Object.entries(tiers)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k}: ${v}`)
    .join("  ")}`
);

if (notes.length) {
  console.log("\nNotes:");
  notes.forEach((n) => console.log("  -", n));
}

if (failures.length) {
  console.error(`\nFAILED (${failures.length}):`);
  failures.forEach((f) => console.error("  -", f));
  process.exit(1);
}
console.log("\nAll data checks passed.");
