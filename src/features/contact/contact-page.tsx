"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Copy, Mail } from "lucide-react";
import { Strings } from "@/components/motion/strings";
import { Button, buttonVariants } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { BRAND } from "@/lib/product/brand";
import { cn } from "@/lib/utils";
import { TOPICS, emailLinks, type Topic } from "./links";

export function ContactPage() {
  const id = useId();
  const [topic, setTopic] = useState<Topic>(TOPICS[0]);
  const [message, setMessage] = useState("");
  const links = emailLinks(topic, message);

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

        <div className="rise rounded-2xl border border-line bg-surface p-5 sm:p-8" style={{ ["--i" as string]: 3 }}>
          <h2 className="text-lg font-semibold">What is it about?</h2>
          <Segmented
            label="What is it about?"
            className="mt-3"
            value={topic.value}
            onChange={(v) => setTopic(TOPICS.find((t) => t.value === v) ?? TOPICS[0])}
            options={TOPICS.map(({ value, label }) => ({ value, label }))}
          />
          <label htmlFor={id} className="mt-6 block text-sm font-medium">
            Your message
          </label>
          <textarea
            id={id}
            rows={7}
            maxLength={1500}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={topic.hint}
            className="mt-1.5 block w-full resize-y rounded-lg border border-line-strong bg-bg px-3.5 py-3 text-base text-fg placeholder:text-subtle hover:border-subtle"
          />
          <div className="mt-5 flex flex-wrap gap-2">
            <a href={links.mail} className={cn(buttonVariants({ variant: "primary", size: "lg" }), "max-sm:w-full")}>
              <Mail />
              Open in email app
            </a>
            <a
              href={links.gmail}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ size: "lg" }), "max-sm:w-full")}
            >
              Open in Gmail
            </a>
          </div>
          <p className="mt-4 text-sm text-muted">
            Your message opens as an email, ready to send. Nothing reaches us until you send it.
          </p>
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
