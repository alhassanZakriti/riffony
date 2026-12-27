"use client";

import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { AuthDivider } from "@/features/auth/social-buttons";
import { linkForBrowser } from "@/lib/in-app-browser";
import { storedOrigin } from "@/lib/visits/stored-origin";

/** Takes the place of the Google button inside apps such as Instagram, where Google refuses to open. */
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
    <div className="space-y-6">
      <section className="rounded-lg bg-surface p-4 ring-1 ring-line ring-inset">
        <h2 className="text-base font-semibold">Open in your browser to use Google</h2>
        <p className="mt-1.5 text-sm text-muted">
          Google sign-in doesn’t work inside {app}. Open the menu at the top of the screen and choose to open this page
          in your browser, or copy the link and paste it into Safari or Chrome.
        </p>
        <Button size="lg" className="mt-4 w-full" onClick={() => void copy()}>
          <Copy />
          Copy link
        </Button>
      </section>
      <AuthDivider />
    </div>
  );
}
