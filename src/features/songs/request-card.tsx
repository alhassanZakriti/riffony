"use client";

import { useState } from "react";
import { Check, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { TextField } from "./dialog";
import { sendRequest } from "./library-api";
import type { Guess } from "./titles";

/** Asks for a song we don't have. */
export function RequestCard({
  guess,
  onGuess,
  heading,
}: {
  guess: Guess;
  onGuess: (guess: Guess) => void;
  heading: string;
}) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const change = (patch: Partial<Guess>) => {
    onGuess({ ...guess, ...patch });
    setState("idle");
    setError(null);
  };

  const send = async () => {
    setState("sending");
    setError(null);
    const problem = await sendRequest(guess.title.trim(), guess.artist.trim());
    setError(problem);
    setState(problem ? "idle" : "sent");
  };

  return (
    <Card>
      <CardHeader title={<span className="break-words">{heading}</span>} description="Ask for it, and we’ll see how many people want it." />
      <CardBody>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Song name" required maxLength={160} value={guess.title} onChange={(title) => change({ title })} />
            <TextField label="Artist" maxLength={160} value={guess.artist} onChange={(artist) => change({ artist })} />
          </div>
          {error && (
            <p role="alert" className="text-sm text-error">
              {error}
            </p>
          )}
          {state === "sent" ? (
            <p role="status" className="flex min-h-12 items-center gap-2 text-base font-medium">
              <Check className="size-5 text-success" aria-hidden />
              Thanks. Your request is counted.
            </p>
          ) : (
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="max-sm:w-full"
              disabled={!guess.title.trim() || state === "sending"}
            >
              <Send />
              {state === "sending" ? "Sending" : "Request this song"}
            </Button>
          )}
        </form>
      </CardBody>
    </Card>
  );
}
