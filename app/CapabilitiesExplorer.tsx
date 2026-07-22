"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  THEMES,
  CELLS,
  EXPLAINERS,
  CELL_BY_ID,
  DAY_ONE_CELLS,
  capabilityName,
  plainDependencies,
  readinessFor,
  type Cell,
  type Theme,
  type Explainer,
  type Readiness,
} from "@/lib/capabilities";
import { track } from "@/lib/track";

// Data and every derivation come from @/lib/capabilities, which reads
// data/matrix.json — the single source of truth. Readiness in particular is
// derived there rather than here, so the browse UI and the AI answer can never
// disagree about what a capability requires.
//
// Browsing is recorded through @/lib/track. Only genuine selections are — a
// theme opened, a capability read, an article read — never back-navigation or
// closing the dialog. The capability this opens on when deep-linked from the AI
// search is recorded by the caller, not here, so it is not counted twice.

// Focusable-elements selector for the focus trap.
const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

// Hovering a card floods it with brand blue. The card and every child inside it
// share one duration and one curve, so the fill, the text and the pills all land
// together and it reads as a single surface flipping — not as layers arriving at
// different times. 150ms keeps it instant on a control people pass over dozens
// of times while browsing.
const COLOR_TRANSITION = "transition-colors duration-150 ease-hover";
const INVERT_TRANSITION =
  "transition-[background-color,border-color,box-shadow,transform] duration-150 ease-hover";

export default function CapabilitiesExplorer({
  onClose,
  initialCapabilityId,
}: {
  onClose: () => void;
  // When set, the explorer opens straight to this capability's detail (inside
  // its theme) instead of the value-area overview. Used by the AI search to
  // deep-link its matched / related capabilities.
  initialCapabilityId?: string;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  const initialCell = initialCapabilityId
    ? CELLS.find((c) => c.id === initialCapabilityId) ?? null
    : null;

  // Drill navigation: overview (themeId null) → theme's cards → detail (selected).
  const [themeId, setThemeId] = useState<string | null>(
    initialCell ? initialCell.theme : null
  );
  const [selected, setSelected] = useState<Cell | null>(initialCell);
  // A "how it works" article, read from the overview. Sits alongside the theme
  // drill rather than inside it — these explain the platform, not a value area.
  const [explainerId, setExplainerId] = useState<string | null>(null);

  const { byTheme, capabilityCount, sourceCount } = useMemo(() => {
    const map = new Map<string, Cell[]>();
    for (const t of THEMES) map.set(t.id, []);
    for (const c of CELLS) {
      const list = map.get(c.theme);
      if (list) list.push(c);
    }
    return {
      byTheme: map,
      capabilityCount: CELLS.length,
      sourceCount: new Set(CELLS.map((c) => c.column)).size,
    };
  }, []);

  const activeTheme = themeId ? THEMES.find((t) => t.id === themeId) ?? null : null;
  const activeCells = themeId ? byTheme.get(themeId) ?? [] : [];

  // Lock scroll, capture focus, restore both on unmount.
  useEffect(() => {
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
      previouslyFocused.current?.focus?.();
    };
  }, []);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab" || !dialogRef.current) return;

    const nodes = dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE);
    if (nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function openTheme(id: string) {
    track("theme_open", { target: id, source: "browse" });
    setThemeId(id);
    setSelected(null);
    setExplainerId(null);
  }

  function backToThemes() {
    setThemeId(null);
    setSelected(null);
    setExplainerId(null);
  }

  /** Selecting a capability card within a theme. */
  function selectCapability(cell: Cell) {
    track("capability_view", { target: cell.id, source: "browse" });
    setSelected(cell);
  }

  function openExplainer(id: string) {
    track("explainer_view", { target: id, source: "browse" });
    setExplainerId(id);
  }

  /** Jump from an article's "capabilities this underpins" into that capability. */
  function openCapability(id: string) {
    const cell = CELL_BY_ID.get(id);
    if (!cell) return;
    track("capability_view", { target: cell.id, source: "explainer_related" });
    setExplainerId(null);
    setThemeId(cell.theme);
    setSelected(cell);
  }

  const activeExplainer = explainerId
    ? EXPLAINERS.find((e) => e.id === explainerId) ?? null
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-center p-[10px]"
      onKeyDown={handleKeyDown}
    >
      {/* Backdrop — click to close */}
      <div
        className="absolute inset-0 bg-stone-900/40"
        aria-hidden="true"
        onClick={onClose}
      />

      {/* Dialog */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="explorer-title"
        className="relative z-10 flex h-full w-full flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-stone-200"
      >
        {/* Header */}
        <header className="flex items-start justify-between gap-4 border-b border-stone-200 px-5 py-4 sm:px-7 sm:py-5">
          <div>
            <h2
              id="explorer-title"
              className="text-lg font-semibold tracking-tight text-brand-ink"
            >
              What AirPal can tell you
            </h2>
            <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
              <Stat value={capabilityCount} label="capabilities" />
              <Stat value={THEMES.length} label="value areas" />
              <Stat value={sourceCount} label="data sources" />
              {/* The strongest honest number in the pitch: what a prospect gets
                  without approving hardware, a feed or an integration project. */}
              <Stat value={DAY_ONE_CELLS.length} label="need nothing from you" />
            </div>
          </div>
          <button
            ref={closeButtonRef}
            onClick={onClose}
            aria-label="Close capabilities explorer"
            className="-mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <line x1="6" y1="6" x2="18" y2="18" />
              <line x1="18" y1="6" x2="6" y2="18" />
            </svg>
          </button>
        </header>

        {/* Body (scrollable) */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          {activeExplainer ? (
            // -------- How it works: an authored article --------
            <ExplainerView
              explainer={activeExplainer}
              onBack={backToThemes}
              onOpenCapability={openCapability}
            />
          ) : !activeTheme ? (
            // -------- Level 1: value-area overview --------
            <div className="flex h-full flex-col">
              <p className="mb-5 text-sm text-stone-500">
                Choose the outcome you care about.
              </p>
              {/* 6 themes, so from lg it is always a 3 × 2 grid that fills the
                  height left under the header: `flex-1` claims the space and
                  `minmax(11rem, 1fr)` splits it evenly between the two rows.
                  The 11rem floor is roughly a tile's natural height — on a short
                  window the rows stop shrinking there and the body scrolls
                  instead of clipping the text. Below lg the grid is
                  content-height and flows normally. */}
              <div className="grid gap-3 sm:grid-cols-2 lg:flex-1 lg:grid-cols-3 lg:[grid-auto-rows:minmax(11rem,1fr)]">
                {THEMES.map((t) => (
                  <ThemeTile
                    key={t.id}
                    theme={t}
                    count={byTheme.get(t.id)?.length ?? 0}
                    onOpen={() => openTheme(t.id)}
                  />
                ))}
              </div>

              {/* Method rather than value — deliberately quieter and below the
                  tiles. The commercial story leads; the credibility detail is
                  there the moment someone reaches for it. */}
              <div className="mt-6 shrink-0 border-t border-stone-200 pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-400">
                  How it works
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {EXPLAINERS.map((e) => (
                    <button
                      key={e.id}
                      onClick={() => openExplainer(e.id)}
                      className={`inline-flex items-center rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 ${COLOR_TRANSITION} hover:border-brand hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand`}
                    >
                      {e.title}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            // -------- Level 2/3: a theme's capabilities + detail --------
            <>
              <button
                onClick={backToThemes}
                className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand transition-colors hover:text-brand-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="15 18 9 12 15 6" />
                </svg>
                All value areas
              </button>

              <div className="mb-5">
                <h3 className="text-xl font-semibold tracking-tight text-brand-ink">
                  {activeTheme.name}
                </h3>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-stone-500">
                  {activeTheme.question}
                </p>
              </div>

              {/* Mobile / tablet: selecting a card drills into its detail (replaces
                  the list) so it's always in view; desktop uses a side panel. */}
              {selected && (
                <div className="mb-4 lg:hidden">
                  <button
                    onClick={() => setSelected(null)}
                    className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 transition-colors hover:text-brand-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded"
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polyline points="15 18 9 12 15 6" />
                    </svg>
                    Back to capabilities
                  </button>
                  <DetailPanel cell={selected} />
                </div>
              )}

              {/* The detail panel takes 2/5 at lg; on very wide screens it drops
                  to 1/4 so the extra room goes to the cards, not to a needlessly
                  wide text column. */}
              <div className="lg:grid lg:grid-cols-5 lg:gap-6 2xl:grid-cols-4">
                {/* Card list — hidden on mobile once a card is selected (drill) */}
                <div
                  className={`${
                    selected ? "hidden lg:grid" : "grid"
                  } gap-3 sm:grid-cols-2 lg:col-span-3 lg:grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3`}
                >
                  {activeCells.map((cell) => (
                    <CapabilityCard
                      key={cell.id}
                      cell={cell}
                      selected={selected?.id === cell.id}
                      onSelect={() => selectCapability(cell)}
                    />
                  ))}
                </div>

                {/* Desktop: sticky detail panel beside the cards */}
                <div className="hidden lg:col-span-2 lg:block 2xl:col-span-1">
                  <div className="sticky top-0">
                    {selected ? (
                      <DetailPanel cell={selected} />
                    ) : (
                      <EmptyDetailPrompt />
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------
function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <span className="text-base font-semibold text-brand-ink">{value}</span>
      <span className="text-xs text-stone-500">{label}</span>
    </div>
  );
}

function ThemeTile({
  theme,
  count,
  onOpen,
}: {
  theme: Theme;
  count: number;
  onOpen: () => void;
}) {
  return (
    <button
      onClick={onOpen}
      className={`group flex h-full flex-col rounded-2xl border border-stone-200 bg-white p-5 text-left ${INVERT_TRANSITION} hover:border-brand hover:bg-brand hover:shadow-sm active:scale-[0.99] motion-safe:hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3
          className={`text-base font-semibold text-brand-ink ${COLOR_TRANSITION} group-hover:text-white`}
        >
          {theme.name}
        </h3>
        <span
          className={`shrink-0 rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-medium text-brand ${COLOR_TRANSITION} group-hover:bg-white/15 group-hover:text-white`}
        >
          {count}
        </span>
      </div>
      <p
        className={`mt-2 flex-1 text-sm leading-relaxed text-stone-500 ${COLOR_TRANSITION} group-hover:text-white/70`}
      >
        {theme.question}
      </p>
      {/* Pill-shaped at rest too (tinted, not filled) so hover only cross-fades
          the colours — the geometry never changes, so nothing shifts. */}
      <span
        className={`mt-4 inline-flex items-center gap-1 self-start rounded-full bg-brand/10 px-3 py-1.5 text-sm font-medium text-brand ${COLOR_TRANSITION} group-hover:bg-white group-hover:text-brand-ink`}
      >
        Explore
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="transition-transform duration-150 ease-hover motion-safe:group-hover:translate-x-0.5"
        >
          <line x1="5" y1="12" x2="19" y2="12" />
          <polyline points="12 5 19 12 12 19" />
        </svg>
      </span>
    </button>
  );
}

function CapabilityCard({
  cell,
  selected,
  onSelect,
}: {
  cell: Cell;
  selected: boolean;
  onSelect: () => void;
}) {
  const readiness = readinessFor(cell);

  // Clicking a card holds the hover look: the selected card stays flooded with
  // brand blue so the answer to "which one am I reading?" is the same visual
  // the click produced. Selected and hovered are deliberately identical — while
  // the cursor sits on another card two read as blue, and only the selected one
  // is still blue once it moves away.
  return (
    <button
      onClick={onSelect}
      aria-pressed={selected}
      className={`group flex flex-col rounded-xl border p-4 text-left ${INVERT_TRANSITION} active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
        selected
          ? "border-brand bg-brand"
          : "border-stone-200 bg-white hover:border-brand hover:bg-brand"
      }`}
    >
      <span
        className={`text-[11px] font-medium uppercase tracking-wide ${COLOR_TRANSITION} ${
          selected ? "text-white/70" : "text-stone-400 group-hover:text-white/70"
        }`}
      >
        {cell.row} × {cell.column}
      </span>
      <span
        className={`mt-1.5 line-clamp-2 text-sm font-medium leading-snug ${COLOR_TRANSITION} ${
          selected ? "text-white" : "text-brand-ink group-hover:text-white"
        }`}
      >
        {cell.what_it_is}
      </span>
      <span className="mt-3">
        <ReadinessPill
          readiness={readiness}
          surface={selected ? "brand" : "hover"}
        />
      </span>
    </button>
  );
}

/**
 * What the airport has to do before this capability can run.
 *
 * This replaces the old AirPal-native-vs-airport-feed pill, which keyed off the
 * data source column and was quietly misleading: Zone Footfall × App Search
 * Queries is an AirPal-native source but still needs a beacon install before it
 * measures anything. Readiness is derived from the capability's actual
 * dependencies, so it answers the question a buyer is really asking.
 *
 * Three of the four tiers are opaque light chips with dark text, so they stay
 * legible on a white panel and on a brand-blue card alike. Only `beacons` needs
 * a variant: its fill is translucent brand blue, which vanishes into a
 * brand-blue card, so there it becomes an opaque near-white blue that keeps the
 * hue and the contrast.
 */
function ReadinessPill({
  readiness,
  surface = "white",
}: {
  readiness: Readiness;
  // Which background the pill sits on: a white panel, a card that floods brand
  // blue on hover, or a card that is already brand blue because it is selected.
  surface?: "white" | "hover" | "brand";
}) {
  // Every class is spelled out in full. Tailwind scans source text, so a class
  // name assembled at runtime (`group-hover:${x}`) would never be generated.
  const tone: Record<
    Readiness["tier"],
    Record<"white" | "hover" | "brand", string>
  > = {
    app: {
      white: "bg-green-100 text-green-800",
      hover: "bg-green-100 text-green-800",
      brand: "bg-green-100 text-green-800",
    },
    beacons: {
      white: "bg-brand/10 text-brand",
      hover: "bg-brand/10 text-brand group-hover:bg-indigo-50",
      brand: "bg-indigo-50 text-brand",
    },
    feed: {
      white: "bg-amber-100 text-amber-800",
      hover: "bg-amber-100 text-amber-800",
      brand: "bg-amber-100 text-amber-800",
    },
    "beacons+feed": {
      white: "bg-stone-100 text-stone-600",
      hover: "bg-stone-100 text-stone-600",
      brand: "bg-stone-100 text-stone-600",
    },
  };

  return (
    <span
      title={readiness.ask}
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${COLOR_TRANSITION} ${tone[readiness.tier][surface]}`}
    >
      {readiness.label}
    </span>
  );
}

function EmptyDetailPrompt() {
  return (
    <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50/60 px-5 py-10 text-center text-sm text-stone-400">
      Select a capability to see what it measures, the data you&rsquo;d need to
      collect, and why it matters.
    </div>
  );
}

function DetailPanel({ cell }: { cell: Cell }) {
  const readiness = readinessFor(cell);
  return (
    <div className="rounded-xl border border-stone-200 bg-stone-50/60 p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h3 className="text-base font-semibold text-brand-ink">
          {capabilityName(cell)}
        </h3>
        <ReadinessPill readiness={readiness} />
      </div>

      <DetailSection title="What it measures">
        <p className="text-sm leading-relaxed text-stone-700">
          {cell.what_it_is}
        </p>
      </DetailSection>

      <DetailSection title="What you’d see">
        <p className="text-sm leading-relaxed text-stone-700">
          {cell.output_form}
        </p>
      </DetailSection>

      {/* Plain-language, and identical to what the AI answer shows — both read
          the same rewrite from meta.dependency_plain_language. */}
      <DetailSection title="Data you’d need to collect">
        <ul className="flex flex-col gap-2">
          {plainDependencies(cell).map((dep, i) => (
            <li
              key={i}
              className="flex gap-2.5 text-sm leading-relaxed text-stone-700"
            >
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand/50" />
              {dep}
            </li>
          ))}
        </ul>
      </DetailSection>

      <DetailSection title="What it takes to switch on">
        <p className="text-sm leading-relaxed text-stone-700">{readiness.ask}</p>
      </DetailSection>

      <DetailSection title="Why it matters">
        <p className="text-sm leading-relaxed text-stone-700">
          {cell.decision_enabled}
        </p>
      </DetailSection>

      {/* Worked examples are the most persuasive copy in the catalogue, and also
          the longest — roughly 800 characters for the pair. Left open they would
          dominate a narrow side panel, so they sit behind a disclosure: the panel
          stays scannable and the proof is one click away. */}
      <DetailSection title="Illustrative examples">
        <details className="group/ex">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded text-sm font-medium text-brand transition-colors hover:text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="transition-transform group-open/ex:rotate-90"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
            See two worked examples
          </summary>
          {/* The examples carry invented figures to make the scenario concrete.
              CLAUDE.md §5 forbids fabricated data reaching a prospect unmarked,
              so the caveat sits above them and inside the disclosure — it is
              read at the same moment as the numbers, not before them. */}
          <p className="mt-3 text-xs italic text-stone-400">
            Illustrative scenarios. The figures are made up to show the shape of
            the insight — they are not measurements from your airport.
          </p>
          <ol className="mt-3 flex list-none flex-col gap-3">
            {cell.examples.map((ex, i) => (
              <li
                key={i}
                className="border-l-2 border-brand/25 pl-3 text-sm leading-relaxed text-stone-700"
              >
                {ex}
              </li>
            ))}
          </ol>
        </details>
      </DetailSection>
    </div>
  );
}

/** A "how it works" article, with links back into the capability catalogue. */
function ExplainerView({
  explainer,
  onBack,
  onOpenCapability,
}: {
  explainer: Explainer;
  onBack: () => void;
  onOpenCapability: (id: string) => void;
}) {
  const related = explainer.related_capabilities
    .map((id) => CELL_BY_ID.get(id))
    .filter((c): c is Cell => Boolean(c));

  return (
    <div>
      <button
        onClick={onBack}
        className="mb-4 inline-flex items-center gap-1.5 rounded text-sm font-medium text-brand transition-colors hover:text-brand-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="15 18 9 12 15 6" />
        </svg>
        All value areas
      </button>

      <div className="max-w-2xl">
        <h3 className="text-xl font-semibold tracking-tight text-brand-ink">
          {explainer.title}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-stone-500">
          {explainer.summary}
        </p>

        <div className="mt-5 flex flex-col gap-3">
          {explainer.body.split("\n\n").map((para, i) => (
            <p key={i} className="text-sm leading-relaxed text-stone-700">
              {para}
            </p>
          ))}
        </div>

        {related.length > 0 && (
          <div className="mt-6 border-t border-stone-200 pt-5">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-stone-400">
              Capabilities this underpins
            </h4>
            <div className="mt-3 flex flex-wrap gap-2">
              {related.map((c) => (
                <button
                  key={c.id}
                  onClick={() => onOpenCapability(c.id)}
                  className={`inline-flex items-center rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 ${COLOR_TRANSITION} hover:border-brand hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand`}
                >
                  {capabilityName(c)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function DetailSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-4 first:mt-0">
      <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-400">
        {title}
      </h4>
      {children}
    </div>
  );
}
