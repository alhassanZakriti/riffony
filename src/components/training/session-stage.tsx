import type { ReactNode } from "react";
import { X } from "lucide-react";
import { ProgressBar } from "@/components/ui/controls";
import { cn } from "@/lib/utils";

/** The screen every exercise runs in: leave on the left, progress across, tally on the right. */
export function SessionStage({
  label,
  progress,
  tally,
  onEnd,
  children,
  footer,
  wide,
}: {
  /** Where you are, e.g. "Note 3 of 20". */
  label: ReactNode;
  progress: number;
  /** Running result, e.g. "2 correct". */
  tally?: ReactNode;
  onEnd: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className={cn(
        "mx-auto flex min-h-dvh flex-col px-4 py-5 sm:px-6",
        wide ? "max-w-5xl" : "max-w-2xl",
      )}
    >
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onEnd}
          aria-label="End session"
          title="End session"
          className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-surface text-muted ring-1 ring-inset ring-line transition-colors hover:bg-elevated hover:text-fg"
        >
          <X className="size-5" />
        </button>
        <ProgressBar value={progress} label="Session progress" tone="skill" className="flex-1" />
      </div>
      <div className="mt-3 flex items-center justify-between gap-4 text-sm text-muted">
        <span className="tabular">{label}</span>
        {tally && <span className="tabular">{tally}</span>}
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-8 py-8">{children}</div>
      {footer && <div className="flex flex-wrap items-center justify-center gap-2 pb-2">{footer}</div>}
    </div>
  );
}

/** Label above a setup control. */
export function SetupField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="text-sm font-medium">{label}</div>
      {children}
    </div>
  );
}
