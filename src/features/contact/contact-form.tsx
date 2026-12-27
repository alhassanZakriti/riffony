"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { Check, Send } from "lucide-react";
import { Strings } from "@/components/motion/strings";
import { Button, buttonVariants } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { AuthField, FormError } from "@/features/auth/auth-fields";
import { sendMessage, type ContactState } from "./actions";
import { MAX_MESSAGE, TOPICS, emailLinks, type Topic } from "./links";

export function ContactForm() {
  // A new key gives a fresh, empty form after a message has gone.
  const [round, setRound] = useState(0);
  return <Form key={round} onAgain={() => setRound((r) => r + 1)} />;
}

function Form({ onAgain }: { onAgain: () => void }) {
  const id = useId();
  const [state, action, pending] = useActionState(sendMessage, null as ContactState);
  // Controlled, so a failed attempt never loses what was written.
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState<Topic>(TOPICS[0]);
  const [message, setMessage] = useState("");

  if (state && "sent" in state) return <Sent email={email} onAgain={onAgain} />;

  const links = emailLinks(topic, message);
  return (
    <form action={action} className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">What is it about?</h2>
        <Segmented
          label="What is it about?"
          className="mt-3"
          value={topic.value}
          onChange={(v) => setTopic(TOPICS.find((t) => t.value === v) ?? TOPICS[0])}
          options={TOPICS.map(({ value, label }) => ({ value, label }))}
        />
        <input type="hidden" name="topic" value={topic.value} />
      </div>

      <AuthField
        label="Your email"
        hint="Only used to reply to you."
        name="email"
        type="email"
        autoComplete="email"
        required
        maxLength={254}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <div>
        <label htmlFor={id} className="block text-sm font-medium">
          Your message
        </label>
        <textarea
          id={id}
          name="message"
          required
          rows={6}
          maxLength={MAX_MESSAGE}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={topic.hint}
          className="mt-1.5 block w-full resize-y rounded-lg border border-line-strong bg-bg px-3.5 py-3 text-base text-fg placeholder:text-subtle hover:border-subtle"
        />
      </div>

      {/* For bots. Hidden from people and from screen readers. */}
      <div className="absolute -left-[9999px]" aria-hidden>
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {state && "error" in state && (
        <div className="space-y-3">
          <FormError>{state.error}</FormError>
          {state.failed && (
            <div className="flex flex-wrap gap-2">
              <a href={links.mail} className={buttonVariants()}>
                Open in email app
              </a>
              <a href={links.gmail} target="_blank" rel="noopener noreferrer" className={buttonVariants()}>
                Open in Gmail
              </a>
            </div>
          )}
        </div>
      )}

      <Button type="submit" variant="primary" size="lg" className="max-sm:w-full" disabled={pending}>
        <Send />
        {pending ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}

function Sent({ email, onAgain }: { email: string; onAgain: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  // The form that had focus is gone, so say what happened from here.
  useEffect(() => heading.current?.focus(), []);

  return (
    <div className="rise py-6 text-center sm:py-10">
      <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-success/14 text-success">
        <Check className="size-7" aria-hidden />
      </span>
      <h2 ref={heading} tabIndex={-1} className="mt-5 font-display text-2xl font-semibold outline-none">
        Message sent
      </h2>
      <p className="mt-2 text-base break-words text-muted">Thank you. We’ll reply to {email}.</p>
      <Strings delay={250} className="my-6 text-brand" />
      <Button onClick={onAgain}>Write another</Button>
    </div>
  );
}
