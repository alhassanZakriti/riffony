import { LandingPage } from "@/features/marketing/landing-page";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/");

export default function HomePage() {
  return <LandingPage />;
}
