import { ViewTransition, type ReactNode } from "react";

/** Pages hand over to each other instead of cutting. Used by template.tsx in each route group. */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
