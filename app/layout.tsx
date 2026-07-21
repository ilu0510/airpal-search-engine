import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

// Self-hosted at build time; exposes the app-wide sans variable used by Tailwind
// (fontFamily.sans → var(--font-sans)) and the preflight html font-family.
const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AirPal Data Analytics",
  description:
    "See what AirPal's airport-data platform can answer. Ask in plain language, or explore the full catalogue of analytics capabilities by the commercial outcome they drive.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={nunito.variable}>
      <body>{children}</body>
    </html>
  );
}
