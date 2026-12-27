import { JsonLd } from "@/components/seo/json-ld";
import { LandingPage } from "@/features/marketing/landing-page";
import { pageMetadata } from "@/lib/seo/pages";
import { siteData } from "@/lib/seo/structured-data";

export const metadata = pageMetadata("/");

export default function HomePage() {
  return (
    <>
      <JsonLd data={siteData} />
      <LandingPage />
    </>
  );
}
