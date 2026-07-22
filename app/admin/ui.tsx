"use client";

/**
 * Shared furniture for the two admin viewers.
 *
 * Deliberately plain — this is a working tool for the AirPal team, not part of
 * the pitch surface, so it borrows the palette but none of the polish budget.
 */

export function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export interface StatSpec {
  label: string;
  value: string;
  /** Amber, for the numbers that mean "read this" rather than "all is well". */
  emphasise?: boolean;
}

export function StatGrid({ stats }: { stats: StatSpec[] }) {
  return (
    <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {stats.map((s) => (
        <div
          key={s.label}
          className="rounded-xl border border-stone-200 bg-white px-4 py-3"
        >
          <dt className="text-xs font-medium uppercase tracking-wide text-stone-400">
            {s.label}
          </dt>
          <dd
            className={`mt-1 text-lg font-semibold ${
              s.emphasise ? "text-[#FF9500]" : "text-stone-900"
            }`}
          >
            {s.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ToolbarButton({
  onClick,
  disabled,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="rounded-lg border border-stone-200 px-3 py-1.5 text-sm text-stone-600 transition-colors hover:border-brand hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-40"
    >
      {children}
    </button>
  );
}

/**
 * A horizontal count bar. Used for the interaction rankings, where the relative
 * size of the top few matters more than the exact number.
 */
export function RankBar({
  label,
  count,
  max,
  sublabel,
}: {
  label: string;
  count: number;
  max: number;
  sublabel?: string;
}) {
  const pct = max > 0 ? Math.round((count / max) * 100) : 0;
  return (
    <li className="flex items-center gap-3 py-1.5">
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <span className="truncate text-sm text-stone-900">{label}</span>
          <span className="shrink-0 text-sm tabular-nums text-stone-500">
            {count}
          </span>
        </div>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
          <div
            className="h-full rounded-full bg-brand"
            style={{ width: `${pct}%` }}
          />
        </div>
        {sublabel && (
          <span className="mt-0.5 block text-xs text-stone-400">{sublabel}</span>
        )}
      </div>
    </li>
  );
}

export function Panel({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-stone-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-stone-900">{title}</h2>
      {hint && <p className="mt-0.5 text-xs text-stone-400">{hint}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

/** Build and download a CSV client-side, from rows already in the browser. */
export function downloadCsv<T extends object>(
  filename: string,
  columns: readonly (keyof T & string)[],
  rows: T[]
): void {
  const cell = (v: unknown) =>
    `"${(v === null || v === undefined ? "" : String(v)).replace(/"/g, '""')}"`;
  // BOM so Excel opens UTF-8 correctly — capability names contain "×".
  const csv = `﻿${columns.join(",")}\n${rows
    .map((r) => columns.map((c) => cell(r[c])).join(","))
    .join("\n")}\n`;

  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" })
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Count occurrences of a key, returned highest-first. */
export function rank<T>(
  items: T[],
  keyOf: (item: T) => string | null
): { key: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    const k = keyOf(item);
    if (!k) continue;
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count);
}
