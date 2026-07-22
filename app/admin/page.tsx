import type { Metadata } from "next";

import QuestionLogViewer from "./QuestionLogViewer";

// Not part of the pitch. Unlinked from the product UI, excluded in robots.txt,
// and marked noindex here as well — belt and braces, because the site is public.
export const metadata: Metadata = {
  title: "Question log — AirPal Data Analytics",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <QuestionLogViewer />;
}
