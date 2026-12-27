import type { Metadata } from "next";
import { PricingSection } from "@/features/marketing/pricing-section";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Free early access to RIFFONY training. Paid plans will appear here when billing is enabled.",
};

export default function PricingPage() {
  return (
    <div className="pt-10 sm:pt-16">
      <PricingSection id="plans" as="h1" />
    </div>
  );
}
