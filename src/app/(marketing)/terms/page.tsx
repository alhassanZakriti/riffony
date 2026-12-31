import Link from "next/link";
import { BRAND } from "@/lib/product/brand";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/terms");

const LINK = "text-fg underline underline-offset-2";
const HEADING = "mt-8 text-lg font-semibold";

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <h1 className="heading-caps text-3xl">Terms of Service</h1>
      <p className="mt-4 text-base text-muted">
        These terms are an agreement between you and Riffony, which runs riffony.pro. By using RIFFONY, with or without an
        account, you agree to them. If you don’t agree, please don’t use it.
      </p>

      <h2 className={HEADING}>The service</h2>
      <p className="mt-2 text-base text-muted">
        RIFFONY is provided as early-access software for personal musical practice. Features may change. When
        you are signed in, your progress is saved to your account. Without an account it stays in your browser and is
        lost if you clear browser data or switch devices.
      </p>
      <p className="mt-3 text-base text-muted">
        We work to keep RIFFONY running well, but we can’t promise that it will always be available or free of errors.
      </p>

      <h2 className={HEADING}>Fair use</h2>
      <p className="mt-2 text-base text-muted">When you use RIFFONY, you may not:</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-base text-muted">
        <li>break the law, or help someone else break it</li>
        <li>commit fraud or send spam</li>
        <li>copy or use other people’s work without the right to</li>
        <li>get around our security, overload the service, or reach accounts and data that aren’t yours</li>
        <li>manipulate scores, including in the daily puzzles, which are shared challenges for learning</li>
      </ul>

      <h2 className={HEADING}>Who owns what</h2>
      <p className="mt-2 text-base text-muted">
        Riffony, and anyone who licenses work to us, owns the RIFFONY service, including its software, design, name and logo.
        You may use it for your own practice while you follow these terms. Songs, videos and names from other sites belong
        to their owners.
      </p>

      <h2 className={HEADING}>Paid plans</h2>
      <p className="mt-2 text-base text-muted">
        If you buy a paid plan, the seller is Paddle.com, our reseller. Paddle.com is the merchant of record for all our
        orders. Paddle takes the payment, adds any tax, sends your receipt and handles refunds. Its{" "}
        <a href="https://www.paddle.com/legal/checkout-buyer-terms" className={LINK}>
          buyer terms
        </a>{" "}
        and{" "}
        <a href="https://www.paddle.com/legal/refund-policy" className={LINK}>
          refund policy
        </a>{" "}
        apply to your purchase. Our{" "}
        <Link href="/refund" className={LINK}>
          Refund Policy
        </Link>{" "}
        explains how to ask for a refund.
      </p>
      <p className="mt-3 text-base text-muted">
        A paid plan renews every month or every year, whichever you chose, at the price shown when you bought it, until you
        cancel. You can cancel at any time from Settings. You then keep the plan until the end of the time you paid for.
      </p>

      <h2 className={HEADING}>Suspending or closing an account</h2>
      <p className="mt-2 text-base text-muted">
        You can stop using RIFFONY at any time, and email us to have your account deleted. We may suspend or close an account
        that seriously or repeatedly breaks these terms, isn’t paid for, or puts the service or other people at risk of fraud
        or a security problem.
      </p>

      <h2 className={HEADING}>Your rights by law</h2>
      <p className="mt-2 text-base text-muted">
        Nothing in these terms takes away rights that the law where you live gives you.
      </p>

      <h2 className={HEADING}>Contact</h2>
      <p className="mt-2 text-base text-muted">
        For questions about these terms or help with a payment, email{" "}
        <a href={`mailto:${BRAND.contactEmail}`} className={LINK}>
          {BRAND.contactEmail}
        </a>
        .
      </p>
    </article>
  );
}
