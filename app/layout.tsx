import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AirPal Data Explorer",
  description:
    "Ask what AirPal's airport-data platform can answer. A search engine over a fixed matrix of movement-metric × data-source capabilities.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
