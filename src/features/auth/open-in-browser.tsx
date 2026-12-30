"use client";

import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { linkForBrowser } from "@/lib/in-app-browser";
import { storedOrigin } from "@/lib/visits/track";

/** Shown once the Google button has asked an app such as Instagram for the real browser, in case it stayed put. */
export function OpenInBrowser({ app }: { app: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(linkForBrowser(location.href, storedOrigin()));
      toast("Link copied");
    } catch {
      toast("Couldn’t copy the link");
    }
  };

  return (
    <section role="status" className="rounded-lg bg-surface p-4 ring-1 ring-line ring-inset">
      <h2 className="text-base font-semibold">Finish in your browser</h2>
      <p className="mt-1.5 text-sm text-muted">
        Google sign-in doesn’t work inside {app}, so it continues in your browser. If that didn’t open, copy the link and
        paste it into Safari or Chrome.
      </p>
      <Button size="lg" className="mt-4 w-full" onClick={() => void copy()}>
        <Copy />
        Copy link
      </Button>
    </section>
  );
}
