"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import matrix from "@/data/matrix.json";

// ---------------------------------------------------------------------------
// Types & data (matrix.json is the single source of truth — never duplicated)
// ---------------------------------------------------------------------------
interface Cell {
  id: string;
  row: string;
  column: string;
  what_it_is: string;
  dependencies: string[];
  decision_enabled: string;
  difficulty: string; // present in the data but intentionally never displayed
  note?: string;
}

const CELLS = matrix.cells as unknown as Cell[];

// Explicit display orders (matched to matrix.json values by exact string).
const ROWS = [
  "Zone Footfall",
  "Zone Dwell Time",
  "Traffic Heatmap",
  "Dwell Heatmap",
  "Pathway Flow",
  "Peak/Off-Peak",
  "Store Entry/Capture Rate",
  "App Search Queries",
  "Challenge Completions",
  "Navigation Requests",
  "Commerce Interactions",
  "Active/Passive Engagement",
] as const;

const COLUMNS = [
  "Flight (FIDS)",
  "Gate",
  "POS",
  "Security",
  "App Search Queries",
  "Challenge Completions",
  "Navigation Requests",
  "Commerce Interaction",
  "Active/Passive Engagement",
] as const;

// Short column headers for the desktop grid.
const COLUMN_SHORT: Record<string, string> = {
  "Flight (FIDS)": "Flight",
  Gate: "Gate",
  POS: "POS",
  Security: "Security",
  "App Search Queries": "Search",
  "Challenge Completions": "Challenge",
  "Navigation Requests": "Nav",
  "Commerce Interaction": "Commerce",
  "Active/Passive Engagement": "Active/pass",
};

// Columns that come from AirPal's own app vs an external airport feed.
const AIRPAL_COLUMNS = new Set<string>([
  "App Search Queries",
  "Challenge Completions",
  "Navigation Requests",
  "Commerce Interaction",
  "Active/Passive Engagement",
]);

function keyOf(row: string, column: string) {
  return `${row}__${column}`;
}

function toSentenceCase(s: string) {
  const lower = s.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

// Focusable-elements selector for the focus trap.
const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export default function CapabilitiesExplorer({
  onClose,
}: {
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  const [selected, setSelected] = useState<Cell | null>(null);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  // Lookup by exact row+column, and stats computed from the data.
  const { lookup, capabilityCount, signalCount, sourceCount } = useMemo(() => {
    const map = new Map<string, Cell>();
    for (const c of CELLS) map.set(keyOf(c.row, c.column), c);
    return {
      lookup: map,
      capabilityCount: CELLS.length,
      signalCount: new Set(CELLS.map((c) => c.row)).size,
      sourceCount: new Set(CELLS.map((c) => c.column)).size,
    };
  }, []);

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

  return (
    <div
      className="fixed inset-0 z-50 flex justify-center sm:p-6"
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
        className="relative z-10 flex h-full w-full max-w-5xl flex-col overflow-hidden bg-white ring-1 ring-stone-200 sm:max-h-full sm:rounded-2xl"
      >
        {/* Header */}
        <header className="flex items-start justify-between gap-4 border-b border-stone-200 px-5 py-4 sm:px-7 sm:py-5">
          <div>
            <h2
              id="explorer-title"
              className="text-lg font-semibold tracking-tight text-stone-900"
            >
              What AirPal can tell you
            </h2>
            <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
              <Stat value={capabilityCount} label="capabilities" />
              <Stat value={signalCount} label="behaviour signals" />
              <Stat value={sourceCount} label="data sources" />
            </div>
          </div>
          <button
            ref={closeButtonRef}
            onClick={onClose}
            aria-label="Close capabilities explorer"
            className="-mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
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
          {/* ---------- Desktop: matrix grid ---------- */}
          <div className="hidden sm:block">
            <div
              className="grid gap-1.5"
              style={{
                gridTemplateColumns:
                  "minmax(104px, 1.3fr) repeat(9, minmax(0, 1fr))",
              }}
            >
              {/* corner */}
              <div aria-hidden="true" />
              {/* column headers */}
              {COLUMNS.map((col) => (
                <div
                  key={col}
                  className="px-1 pb-1 text-center text-[11px] font-medium leading-tight text-stone-500"
                >
                  {COLUMN_SHORT[col]}
                </div>
              ))}

              {/* rows */}
              {ROWS.map((row) => (
                <Fragment key={row}>
                  <div className="flex items-center justify-end pr-2.5 text-right text-xs leading-tight text-stone-600">
                    {toSentenceCase(row)}
                  </div>
                  {COLUMNS.map((col) => {
                    const cell = lookup.get(keyOf(row, col));
                    if (!cell) {
                      return (
                        <div
                          key={col}
                          aria-hidden="true"
                          className="h-11 rounded-md border border-dashed border-stone-200"
                        />
                      );
                    }
                    const isSelected = selected?.id === cell.id;
                    return (
                      <button
                        key={col}
                        onClick={() => setSelected(cell)}
                        aria-pressed={isSelected}
                        aria-label={`${row} × ${col}`}
                        className={
                          isSelected
                            ? "h-11 rounded-md border border-teal-600 bg-teal-600 ring-2 ring-teal-300 ring-offset-1 focus:outline-none"
                            : "h-11 rounded-md border border-teal-200 bg-teal-50 transition-colors hover:border-teal-400 hover:bg-teal-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-1"
                        }
                      />
                    );
                  })}
                </Fragment>
              ))}
            </div>

            {/* legend */}
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] text-stone-400">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-4 rounded border border-teal-200 bg-teal-50" />
                available capability
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-4 rounded border border-dashed border-stone-200" />
                not applicable
              </span>
            </div>

            {/* desktop detail area */}
            <div className="mt-6">
              {selected ? (
                <DetailPanel cell={selected} />
              ) : (
                <EmptyDetailPrompt />
              )}
            </div>
          </div>

          {/* ---------- Mobile: accordion ---------- */}
          <div className="sm:hidden">
            {ROWS.map((row) => {
              const rowCells = COLUMNS.map((c) => lookup.get(keyOf(row, c))).filter(
                (c): c is Cell => Boolean(c)
              );
              const expanded = expandedRow === row;
              return (
                <div key={row} className="border-b border-stone-200">
                  <button
                    onClick={() => setExpandedRow(expanded ? null : row)}
                    aria-expanded={expanded}
                    className="flex w-full items-center justify-between gap-3 py-3.5 text-left focus:outline-none"
                  >
                    <span className="text-sm font-medium text-stone-800">
                      {toSentenceCase(row)}
                    </span>
                    <span className="flex items-center gap-2 text-xs text-stone-400">
                      {rowCells.length}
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
                        className={`transition-transform ${
                          expanded ? "rotate-180" : ""
                        }`}
                      >
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </span>
                  </button>

                  {expanded && (
                    <div className="pb-4">
                      <ul className="flex flex-col gap-1.5">
                        {rowCells.map((cell) => {
                          const isSelected = selected?.id === cell.id;
                          return (
                            <li key={cell.id}>
                              <button
                                onClick={() => setSelected(cell)}
                                aria-pressed={isSelected}
                                className={`w-full rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${
                                  isSelected
                                    ? "border-teal-500 bg-teal-50 text-teal-900"
                                    : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
                                }`}
                              >
                                {cell.column}
                              </button>
                            </li>
                          );
                        })}
                      </ul>

                      {selected && selected.row === row && (
                        <div className="mt-3">
                          <DetailPanel cell={selected} />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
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
      <span className="text-base font-semibold text-stone-900">{value}</span>
      <span className="text-xs text-stone-500">{label}</span>
    </div>
  );
}

function EmptyDetailPrompt() {
  return (
    <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50/60 px-5 py-8 text-center text-sm text-stone-400">
      Select a capability to see what it measures, the data you&rsquo;d need to
      collect, and why it matters.
    </div>
  );
}

function DetailPanel({ cell }: { cell: Cell }) {
  const native = AIRPAL_COLUMNS.has(cell.column);
  return (
    <div className="rounded-xl border border-stone-200 bg-stone-50/60 p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h3 className="text-base font-semibold text-stone-900">
          {cell.row} × {cell.column}
        </h3>
        <span
          className={
            native
              ? "inline-flex items-center rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-medium text-teal-800"
              : "inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800"
          }
        >
          {native ? "AirPal-native data" : "Needs an airport feed"}
        </span>
      </div>

      <DetailSection title="What it measures">
        <p className="text-sm leading-relaxed text-stone-700">{cell.what_it_is}</p>
      </DetailSection>

      <DetailSection title="Data you’d need to collect">
        <div className="flex flex-wrap gap-1.5">
          {cell.dependencies.map((dep, i) => (
            <span
              key={i}
              className="inline-flex rounded-md border border-stone-200 bg-white px-2 py-1 text-xs text-stone-600"
            >
              {dep}
            </span>
          ))}
        </div>
      </DetailSection>

      <DetailSection title="Why it matters">
        <p className="text-sm leading-relaxed text-stone-700">
          {cell.decision_enabled}
        </p>
      </DetailSection>

      {cell.note && (
        <p className="mt-4 border-t border-stone-200 pt-3 text-xs italic text-stone-400">
          Note: {cell.note}
        </p>
      )}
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
