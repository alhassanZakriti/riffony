"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Strings } from "@/components/motion/strings";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/product/brand";
import { ContactForm } from "./contact-form";

export function ContactPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 pb-20 sm:px-6 sm:pt-16 sm:pb-28">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div>
          <h1 className="rise heading-caps text-4xl sm:text-5xl">Contact</h1>
          <p className="rise mt-4 max-w-md text-lg text-muted" style={{ ["--i" as string]: 1 }}>
            Stuck on something, found a bug, or have an idea for an exercise? Write to us.
          </p>
          <div className="rise mt-8" style={{ ["--i" as string]: 2 }}>
            <p className="text-sm text-muted">Email</p>
            <a
              href={`mailto:${BRAND.contactEmail}`}
              className="mt-1 inline-block font-display text-xl font-semibold break-all underline-offset-4 hover:underline"
            >
              {BRAND.contactEmail}
            </a>
            <CopyAddress />
          </div>
          <Strings delay={300} className="mt-10 text-brand max-lg:hidden" />
        </div>

        <div className="rise relative overflow-hidden rounded-2xl border border-line bg-surface p-5 sm:p-8" style={{ ["--i" as string]: 3 }}>
          <ContactForm />
        </div>
      </div>
    </div>
  );
}

function CopyAddress() {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    window.clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(BRAND.contactEmail);
      setState("copied");
    } catch {
      setState("failed");
    }
    timer.current = window.setTimeout(() => setState("idle"), 2500);
  };

  return (
    <div className="mt-3">
      <Button size="sm" onClick={() => void copy()}>
        {state === "copied" ? <Check /> : <Copy />}
        <span aria-live="polite">
          {state === "copied" ? "Copied" : state === "failed" ? "Couldn’t copy it" : "Copy address"}
        </span>
      </Button>
    </div>
  );
}
