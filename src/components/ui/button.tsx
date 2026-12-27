import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-[color,background-color,box-shadow,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 select-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        /** Raised: the darker lower edge collapses when pressed. */
        primary:
          "sheen bg-brand text-brand-fg shadow-[inset_0_-3px_0_var(--brand-edge)] hover:bg-brand-hover active:translate-y-px active:shadow-none",
        /** For use on a solid brand panel. */
        inverse: "bg-brand-fg text-brand hover:opacity-90 focus-visible:outline-brand-fg",
        secondary: "bg-elevated text-fg hover:bg-line",
        /** Third-party sign-in. */
        provider: "bg-white text-[#111113] ring-1 ring-inset ring-black/15 hover:bg-[#ececec]",
        ghost: "text-muted hover:bg-elevated hover:text-fg",
        danger: "bg-error/12 text-error hover:bg-error/20",
      },
      size: {
        sm: "h-9 px-3",
        md: "h-11 px-4",
        lg: "h-12 px-6 text-base",
        icon: "size-10",
      },
    },
    defaultVariants: { variant: "secondary", size: "md" },
  },
);

type Variants = VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, type = "button", ...props }: ComponentProps<"button"> & Variants) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export function ButtonLink({ className, variant, size, ...props }: ComponentProps<typeof Link> & Variants) {
  return <Link className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
