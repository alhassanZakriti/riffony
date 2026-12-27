import type { ReactNode } from "react";

/** Uppercase treatment for a short section heading, for use inside CardHeader titles. */
export function Caps({ children }: { children: ReactNode }) {
  return <span className="heading-caps">{children}</span>;
}
