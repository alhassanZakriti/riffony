import type { Metadata } from "next";

/** Kept out of search results, but links on them still count. */
export const metadata: Metadata = { robots: { index: false, follow: true } };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children;
}
