import Link from "next/link";
import { BRAND } from "@/lib/product/brand";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/terms");

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <h1 className="heading-caps text-3xl">Terms of Service</h1>
      <p className="mt-4 text-base text-muted">
        RIFFONY is provided as early-access software for personal musical practice. Features may change. When
        you are signed in, your progress is saved to your account. Without an account it stays in your browser and is
        lost if you clear browser data or switch devices.
      </p>
      <p className="mt-3 text-base text-muted">
        Daily puzzles are shared challenges scored for learning and engagement. Do not attempt to manipulate scoring
        systems for unfair advantage in any future competitive features.
      </p>
      <p className="mt-3 text-base text-muted">
        If you buy a paid plan, the seller is Paddle.com, our reseller and merchant of record. Paddle takes the payment, adds
        any tax, sends your receipt and handles refunds. Its{" "}
        <a href="https://www.paddle.com/legal/checkout-buyer-terms" className="text-fg underline underline-offset-2">
          buyer terms
        </a>{" "}
        and{" "}
        <a href="https://www.paddle.com/legal/refund-policy" className="text-fg underline underline-offset-2">
          refund policy
        </a>{" "}
        apply to your purchase. Our{" "}
        <Link href="/refund" className="text-fg underline underline-offset-2">
          Refund Policy
        </Link>{" "}
        explains how to ask for a refund.
      </p>
      <p className="mt-3 text-base text-muted">
        A paid plan renews every month or every year, whichever you chose, at the price shown when you bought it, until you
        cancel. You can cancel at any time from Settings. You then keep the plan until the end of the time you paid for.
      </p>
      <p className="mt-3 text-base text-muted">
        For help with a payment, email{" "}
        <a href={`mailto:${BRAND.contactEmail}`} className="text-fg underline underline-offset-2">
          {BRAND.contactEmail}
        </a>
        .
      </p>
    </article>
  );
}
