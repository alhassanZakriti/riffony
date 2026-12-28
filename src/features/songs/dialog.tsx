"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A question over the page: a sheet from the bottom on phones, a box in the middle on larger screens.
 * `inline` puts it in the page instead, for when something on the page may not be covered.
 */
export function Dialog({
  title,
  onClose,
  inline = false,
  children,
}: {
  title: ReactNode;
  onClose: () => void;
  inline?: boolean;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (inline) element?.show();
    else element?.showModal();
    // Start at the title, so a phone doesn't open its keyboard over the choices.
    heading.current?.focus();
    return () => element?.close();
  }, [inline]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // A click on the backdrop targets the dialog itself.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => inline && e.key === "Escape" && onClose()}
      className={cn(
        "w-full max-w-none text-fg ring-1 ring-line ring-inset",
        inline
          ? "static mx-0 mt-0 mb-5 rounded-xl bg-bg"
          : "mx-0 mt-auto mb-0 rounded-t-2xl bg-surface backdrop:bg-black/70 sm:m-auto sm:max-w-md sm:rounded-2xl",
      )}
    >
      <div className="px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-3">
          <h2 ref={heading} id={titleId} tabIndex={-1} className="text-lg font-semibold outline-none">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-lg text-muted hover:text-fg"
          >
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export const inputClass =
  "h-12 w-full min-w-0 rounded-lg border border-line-strong bg-bg px-3 text-base text-fg placeholder:text-subtle hover:border-subtle";

/** A labelled text box. */
export function TextField({
  label,
  hint,
  error,
  value,
  onChange,
  ...props
}: Omit<React.ComponentProps<"input">, "onChange" | "value"> & {
  label: string;
  hint?: string;
  error?: string | null;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        className={`${inputClass} mt-1.5`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        autoComplete="off"
        {...props}
      />
      {note && (
        <p id={`${id}-note`} role={error ? "alert" : undefined} className={`mt-1.5 text-sm ${error ? "text-error" : "text-muted"}`}>
          {note}
        </p>
      )}
    </div>
  );
}
