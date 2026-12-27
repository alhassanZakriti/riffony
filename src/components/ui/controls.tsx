"use client";

import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Switch({
  checked,
  onChange,
  label,
  className,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        // The pseudo-element widens the touch target to 44px.
        "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors after:absolute after:-inset-2",
        checked ? "border-brand bg-brand" : "border-line-strong bg-elevated",
        className,
      )}
    >
      <span
        className={cn(
          "inline-block size-5 rounded-full transition-transform",
          checked ? "translate-x-[23px] bg-brand-fg" : "translate-x-[3px] bg-muted",
        )}
      />
    </button>
  );
}

export function Slider({
  value,
  min,
  max,
  step = 1,
  onChange,
  label,
  format,
  className,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  label: string;
  format?: (v: number) => ReactNode;
  className?: string;
}) {
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <input
        type="range"
        className="range w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ ["--fill" as string]: `${fill}%` }}
      />
      {format && <span className="tabular w-16 shrink-0 text-right text-sm text-muted">{format(value)}</span>}
    </div>
  );
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-11 rounded-lg border border-line-strong bg-bg px-3 text-sm text-fg hover:border-subtle",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Kbd({ children, className, size = "md" }: { children: ReactNode; className?: string; size?: "sm" | "md" | "lg" }) {
  return (
    <kbd
      className={cn(
        "inline-flex items-center justify-center rounded-md border border-b-2 border-line-strong bg-elevated font-medium text-fg",
        size === "sm" && "h-5 min-w-5 px-1 text-xs",
        size === "md" && "h-7 min-w-7 px-2 text-xs",
        size === "lg" && "h-12 min-w-12 px-4 text-lg",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "accent" | "success" | "error" | "warning";
  className?: string;
}) {
  const tones = {
    neutral: "bg-elevated text-muted",
    accent: "bg-accent/14 text-accent",
    success: "bg-success/14 text-success",
    error: "bg-error/14 text-error",
    warning: "bg-warning/14 text-warning",
  };
  return (
    <span className={cn("inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-medium", tones[tone], className)}>
      {children}
    </span>
  );
}

export function ProgressBar({ value, className, tone = "accent", label }: { value: number; className?: string; tone?: "accent" | "success" | "fg" | "skill"; label: string }) {
  const tones = { accent: "bg-accent", success: "bg-success", fg: "bg-fg", skill: "bg-skill" };
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-elevated", className)}
    >
      <div className={cn("h-full rounded-full transition-[width] duration-300", tones[tone])} style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}

export function ProgressRing({ value, size = 56, stroke = 5, children, label }: { value: number; size?: number; stroke?: number; children?: ReactNode; label: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--elevated)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          className="transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-elevated motion-reduce:animate-none in-data-[reduced-motion=true]:animate-none", className)} />;
}

export function Field({ label, description, children, className }: { label: string; description?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8", className)}>
      <div className="min-w-0">
        <div className="text-base text-fg">{label}</div>
        {description && <div className="mt-0.5 text-sm text-muted">{description}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}
