"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

const inputClass =
  "h-12 w-full rounded-lg border border-line-strong bg-bg px-3.5 text-base text-fg placeholder:text-subtle hover:border-subtle";

type FieldProps = Omit<ComponentProps<"input">, "id"> & { label: string; hint?: string; action?: ReactNode };

export function AuthField({ label, hint, action, children, className, ...props }: FieldProps) {
  const id = useId();
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {action}
      </div>
      <div className="relative">
        <input
          id={id}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={cn(inputClass, className)}
          {...props}
        />
        {children}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function PasswordField({
  startShown = false,
  ...props
}: Omit<FieldProps, "type" | "children"> & { startShown?: boolean }) {
  const [shown, setShown] = useState(startShown);
  return (
    <AuthField {...props} type={shown ? "text" : "password"} className="pr-12">
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-label={shown ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-lg text-muted hover:text-fg"
      >
        {shown ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
      </button>
    </AuthField>
  );
}

export function FormError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-lg bg-error/12 px-4 py-3 text-sm text-error">
      {children}
    </p>
  );
}
