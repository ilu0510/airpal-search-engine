/**
 * Shared read model over data/matrix.json — the single source of truth.
 *
 * Imported by BOTH the server route and the client explorer, so everything in
 * here (and everything in matrix.json) is safe to ship to a browser. Analyst-only
 * metadata lives in data/internal-notes.json and is never imported from app/.
 *
 * Derivations live here rather than in either consumer so the API answer and the
 * browse UI can never disagree about a capability's readiness or requirements.
 */
import matrix from "@/data/matrix.json";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export interface Theme {
  id: string;
  name: string;
  question: string;
}

export interface Cell {
  id: string;
  row: string;
  column: string;
  theme: string;
  what_it_is: string;
  output_form: string;
  decision_enabled: string;
  /** Exactly two authored worked examples. `npm run check:data` enforces this. */
  examples: string[];
  dependencies: string[];
}

export interface Explainer {
  id: string;
  title: string;
  summary: string;
  question_forms: string[];
  body: string;
  related_capabilities: string[];
}

export interface PlaybookStep {
  capability_id: string;
  why: string;
}

export interface Playbook {
  id: string;
  theme: string;
  title: string;
  question: string;
  steps: PlaybookStep[];
}

export interface RequirementClass {
  id: RequirementId;
  name: string;
  short: string;
  detail: string;
}

export type RequirementId = "app" | "beacons" | "feed";
export type ReadinessTier = "app" | "beacons" | "feed" | "beacons+feed";

export interface Readiness {
  tier: ReadinessTier;
  /** Short badge label, e.g. "Needs a beacon install". */
  label: string;
  /** What the airport has to do, e.g. "You grant site access". */
  ask: string;
  /** True when nothing is required from the airport beyond the app. */
  dayOne: boolean;
  /** Plain-language list of everything this capability requires. */
  needs: string[];
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------
const meta = matrix.meta as unknown as {
  outcome_themes: Theme[];
  canonical_dependencies: string[];
  requirement_classes: RequirementClass[];
  dependency_requirements: Record<string, RequirementId>;
  dependency_plain_language: Record<string, string>;
};

export const THEMES: Theme[] = meta.outcome_themes;
export const CELLS: Cell[] = matrix.cells as unknown as Cell[];
export const EXPLAINERS: Explainer[] = matrix.explainers as unknown as Explainer[];
export const PLAYBOOKS: Playbook[] = matrix.playbooks as unknown as Playbook[];
export const REQUIREMENT_CLASSES = meta.requirement_classes;

export const CELL_BY_ID = new Map(CELLS.map((c) => [c.id, c]));
export const EXPLAINER_BY_ID = new Map(EXPLAINERS.map((e) => [e.id, e]));
export const PLAYBOOK_BY_ID = new Map(PLAYBOOKS.map((p) => [p.id, p]));
export const THEME_BY_ID = new Map(THEMES.map((t) => [t.id, t]));

const REQUIREMENT_OF = meta.dependency_requirements;
const PLAIN_LANGUAGE = meta.dependency_plain_language;

export function capabilityName(c: Cell): string {
  return `${c.row} × ${c.column}`;
}

/** Each dependency rewritten for a non-technical reader. */
export function plainDependencies(c: Cell): string[] {
  return c.dependencies.map((d) => PLAIN_LANGUAGE[d] ?? d);
}

// ---------------------------------------------------------------------------
// Readiness — what it takes to switch a capability on.
// Derived from dependencies, so it can never drift from the data.
// ---------------------------------------------------------------------------
const TIER_COPY: Record<ReadinessTier, { label: string; ask: string }> = {
  app: { label: "Available on day one", ask: "Nothing required from the airport" },
  beacons: { label: "Needs a beacon install", ask: "You grant site access" },
  feed: { label: "Needs a data feed", ask: "You or your tenants supply data" },
  "beacons+feed": {
    label: "Needs beacons and a data feed",
    ask: "Site access, plus data from you or your tenants",
  },
};

export function readinessFor(c: Cell): Readiness {
  const classes = new Set(c.dependencies.map((d) => REQUIREMENT_OF[d]));
  const beacons = classes.has("beacons");
  const feed = classes.has("feed");
  const tier: ReadinessTier =
    beacons && feed ? "beacons+feed" : beacons ? "beacons" : feed ? "feed" : "app";

  return {
    tier,
    label: TIER_COPY[tier].label,
    ask: TIER_COPY[tier].ask,
    dayOne: tier === "app",
    needs: plainDependencies(c),
  };
}

/**
 * Up to `limit` other capabilities in the same outcome theme, ranked so siblings
 * sharing the matched metric (row) or data source (column) come first. Derived
 * from the data, so a "related" capability can never be hallucinated.
 */
export function relatedFor(cell: Cell, limit = 3): { id: string; name: string }[] {
  return CELLS.filter((c) => c.theme === cell.theme && c.id !== cell.id)
    .map((c) => ({
      c,
      score: (c.row === cell.row ? 2 : 0) + (c.column === cell.column ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score) // stable sort → array order preserved on ties
    .slice(0, limit)
    .map(({ c }) => ({ id: c.id, name: capabilityName(c) }));
}

// ---------------------------------------------------------------------------
// Inventory — "we have this data, what does it unlock?"
// ---------------------------------------------------------------------------
/** The only two inputs AirPal genuinely cannot bring itself. */
export type FeedSource = "POS" | "Security";

const FEED_DEPENDENCY: Record<FeedSource, string> = {
  POS: "POS data integration (requires concessionaire cooperation)",
  Security: "Security throughput data feed",
};

const FEED_LABEL: Record<FeedSource, string> = {
  POS: "till data from your shops",
  Security: "security throughput figures",
};

/** Map whatever the buyer called it onto the two canonical feeds. */
export function normalizeSources(input: string[]): FeedSource[] {
  const found = new Set<FeedSource>();
  for (const raw of input) {
    const s = raw.toLowerCase();
    if (/\bpos\b|till|point of sale|epos|transaction|sales data|revenue data/.test(s)) {
      found.add("POS");
    }
    if (/security|queue|screening|throughput/.test(s)) {
      found.add("Security");
    }
  }
  return [...found];
}

export interface Inventory {
  /** Feeds the buyer said they have. */
  sources: FeedSource[];
  sourceLabels: string[];
  /** Unlocked once beacons are installed and those feeds are connected. */
  unlocked: number;
  /** Of those, the ones needing no beacon install. */
  beforeBeacons: number;
  total: number;
  /** A handful of the strongest unlocked capabilities to name. */
  highlights: { id: string; name: string; why: string }[];
  /** The single feed that would unlock the most additional capabilities. */
  nextUnlock: { source: FeedSource; label: string; additional: number } | null;
}

/** Does this capability's feed requirement sit inside the supplied set? */
function feedsSatisfied(c: Cell, have: Set<FeedSource>): boolean {
  return c.dependencies.every((d) => {
    if (REQUIREMENT_OF[d] !== "feed") return true;
    return [...have].some((s) => FEED_DEPENDENCY[s] === d);
  });
}

export function inventoryFor(sources: FeedSource[]): Inventory {
  const have = new Set(sources);
  const available = CELLS.filter((c) => feedsSatisfied(c, have));
  const beforeBeacons = available.filter((c) => readinessFor(c).tier !== "beacons" && readinessFor(c).tier !== "beacons+feed");

  // Prefer capabilities that actually use one of the supplied feeds — those are
  // the ones the buyer is really asking about — then fall back to day-one ones.
  const usesTheirFeed = available.filter((c) =>
    c.dependencies.some((d) => REQUIREMENT_OF[d] === "feed")
  );
  const pool = usesTheirFeed.length ? usesTheirFeed : available;

  const highlights = pool.slice(0, 4).map((c) => ({
    id: c.id,
    name: capabilityName(c),
    why: c.decision_enabled,
  }));

  const missing = (["POS", "Security"] as FeedSource[]).filter((s) => !have.has(s));
  const nextUnlock = missing
    .map((source) => {
      const withIt = new Set([...have, source]);
      const additional =
        CELLS.filter((c) => feedsSatisfied(c, withIt)).length - available.length;
      return { source, label: FEED_LABEL[source], additional };
    })
    .sort((a, b) => b.additional - a.additional)[0];

  return {
    sources,
    sourceLabels: sources.map((s) => FEED_LABEL[s]),
    unlocked: available.length,
    beforeBeacons: beforeBeacons.length,
    total: CELLS.length,
    highlights,
    nextUnlock: nextUnlock && nextUnlock.additional > 0 ? nextUnlock : null,
  };
}

/** Capabilities requiring nothing from the airport — the day-one set. */
export const DAY_ONE_CELLS = CELLS.filter((c) => readinessFor(c).dayOne);
