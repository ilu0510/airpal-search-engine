"use client";

import { useEffect, useRef } from "react";
import { CELLS } from "@/lib/capabilities";

/**
 * The first thing an airport commercial sees. Its only job is to correct the
 * one assumption a visitor most easily arrives with — that this is a dashboard
 * of their own data — and then name the two ways in and get out of the way.
 *
 * Kept to three short lines by intent. Everything else about the product is
 * already on the page behind it: the lockup, the composer, the starter prompts
 * and the "Explore all capabilities" button.
 *
 * Deliberately NOT tracked. `lib/track.ts` records selections — a value area
 * opened, a capability read — not chrome a visitor has no choice about
 * dismissing, which would tell us nothing anyone would act on.
 *
 * Accessibility mirrors `CapabilitiesExplorer`: focus trap, Escape, scroll
 * lock, focus restored on unmount. That restore is load-bearing here — the
 * hero composer is autofocused underneath, so dismissing this puts the cursor
 * straight in the input.
 */

// Same selector the explorer traps on.
const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export default function WelcomeModal({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useEffect(() => {
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // The primary action, not the close button: the expected exit is "start
    // asking", and Enter should do the obvious thing.
    ctaRef.current?.focus();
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
      className="fixed inset-0 z-[60] flex items-center justify-center p-5"
      onKeyDown={handleKeyDown}
    >
      {/* Backdrop — click to dismiss */}
      <div
        className="absolute inset-0 bg-stone-900/40"
        aria-hidden="true"
        onClick={onClose}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-xl ring-1 ring-stone-200 sm:p-7"
      >
        <button
          onClick={onClose}
          aria-label="Dismiss"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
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
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        <h2
          id="welcome-title"
          className="pr-8 text-lg font-semibold tracking-tight text-brand-ink"
        >
          What this is
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-stone-700">
          A catalogue of what AirPal could measure for your airport. It holds
          none of your data and won&rsquo;t return numbers about your terminal.
        </p>

        <div className="mt-5 flex flex-col gap-3 border-t border-stone-100 pt-5">
          <p className="text-sm leading-relaxed text-stone-700">
            <span className="font-semibold text-brand-ink">Ask a question</span>{" "}
            in plain language, and we&rsquo;ll show you the closest thing we can
            measure.
          </p>
          <p className="text-sm leading-relaxed text-stone-700">
            {/* Counted from the catalogue, never typed — the number moves the
                day a cell is added. Same source as the explorer's header. */}
            <span className="font-semibold text-brand-ink">
              Or browse all {CELLS.length} capabilities
            </span>
            , grouped by the commercial question they answer.
          </p>
        </div>

        <button
          ref={ctaRef}
          onClick={onClose}
          className="mt-6 w-full rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
        >
          Start asking
        </button>
      </div>
    </div>
  );
}
