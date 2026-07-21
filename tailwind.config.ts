import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}"],
  future: {
    // Compile `hover:` to @media (hover: hover) and (pointer: fine). Without
    // this, tapping a card on a touch device leaves it stuck in its hover state.
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        // AirPal brand tokens (source: AirPal-v2/packages/ui/src/tokens.ts)
        brand: {
          DEFAULT: "#344EAD", // BRAND_PRIMARY — fills, accents, links
          light: "#829DFF", // BRAND_PRIMARY_LIGHT
          ink: "#262626", // NEUTRAL_INK — body text on white
        },
      },
      transitionTimingFunction: {
        // One curve shared by every part of a hovering card, so the fill, the
        // text and the pills all invert in the same frame.
        hover: "cubic-bezier(0.25, 0.1, 0.25, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
