import { PricingSection } from "@/features/marketing/pricing-section";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/pricing");

export default function PricingPage() {
  return (
    <div className="pt-10 sm:pt-16">
      <PricingSection id="plans" as="h1" checkout />
    </div>
  );
}
