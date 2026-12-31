import { BRAND } from "@/lib/product/brand";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/refund");

const LINK = "text-fg underline underline-offset-2";

/** Says no more than Paddle's own policy does, since Paddle is the seller and decides on refunds. */
export default function RefundPage() {
  return (
    <article className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <h1 className="heading-caps text-3xl">Refund Policy</h1>
      <p className="mt-4 text-base text-muted">
        If you buy a paid plan on RIFFONY, the seller is Paddle.com, our reseller and merchant of record.{" "}
        <a href="https://www.paddle.com/legal/refund-policy" className={LINK}>
          Paddle’s refund policy
        </a>{" "}
        applies to every purchase, and Paddle handles refunds. This page sums it up. If the two ever differ, Paddle’s
        policy is the one that counts.
      </p>

      <h2 className="mt-8 text-lg font-semibold">How to ask for a refund</h2>
      <p className="mt-2 text-base text-muted">
        Ask within 14 days of the payment. Go to{" "}
        <a href="https://paddle.net" className={LINK}>
          paddle.net
        </a>{" "}
        and choose “Request refund”, or use the support link on your receipt. Paddle looks at each request and gives you
        an answer.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Your rights by law</h2>
      <p className="mt-2 text-base text-muted">
        Many countries also give you a legal right to cancel a purchase and get your money back. In the EU and the UK, for
        example, this is usually within 14 days of your first payment. Nothing on this page takes those rights away.
        Paddle’s policy lists the time limits and conditions for each country.
      </p>

      <h2 className="mt-8 text-lg font-semibold">How you are paid back</h2>
      <p className="mt-2 text-base text-muted">
        An approved refund goes back to the way you paid where possible, within 14 days of being approved. The paid plan
        ends when the refund is made. Your account and progress stay, and you can keep using what is free.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Stopping a plan</h2>
      <p className="mt-2 text-base text-muted">
        You can cancel at any time from Settings, or at paddle.net. You won’t be charged again, and you keep the plan until
        the end of the time you paid for. Cancelling does not send a refund by itself, so ask for one if you want it.
      </p>

      <h2 className="mt-8 text-lg font-semibold">If something doesn’t work</h2>
      <p className="mt-2 text-base text-muted">
        Email{" "}
        <a href={`mailto:${BRAND.contactEmail}`} className={LINK}>
          {BRAND.contactEmail}
        </a>{" "}
        and tell us what went wrong, so we can try to fix it. You can still ask Paddle for a refund.
      </p>
    </article>
  );
}
