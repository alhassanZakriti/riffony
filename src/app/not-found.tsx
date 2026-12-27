import { ButtonLink } from "@/components/ui/button";
import { MarketingShell } from "@/features/marketing/marketing-shell";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <MarketingShell>
      <section className="mx-auto max-w-2xl px-4 py-14 sm:px-6 sm:py-20">
        <h1 className="heading-caps text-3xl sm:text-4xl">Page not found</h1>
        <p className="mt-4 text-lg text-muted">
          There’s nothing at this address. The link may be old, or have a typo in it.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <ButtonLink href="/" variant="primary" size="lg" className="max-sm:w-full">
            Go to the homepage
          </ButtonLink>
          <ButtonLink href="/daily-puzzle" size="lg" className="max-sm:w-full">
            Play today’s puzzle
          </ButtonLink>
        </div>
      </section>
    </MarketingShell>
  );
}
