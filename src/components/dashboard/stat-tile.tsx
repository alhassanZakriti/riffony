import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function StatTile({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 bg-surface p-4 sm:p-5", className)}>
      <div className="text-sm text-muted">{label}</div>
      <div className="mt-1 font-display text-xl font-bold tabular sm:text-2xl">{value}</div>
      {hint && <div className="mt-1 text-xs text-subtle">{hint}</div>}
    </div>
  );
}

/** One panel split by hairlines, so related numbers read as a set. */
export function StatRow({ children }: { children: ReactNode }) {
  return (
    <div className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-line ring-1 ring-line lg:grid-cols-4">
      {children}
    </div>
  );
}
