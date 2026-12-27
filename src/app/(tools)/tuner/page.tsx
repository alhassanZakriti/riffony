import { TunerPage } from "@/features/tuner/tuner-page";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/tuner");

export default function Page() {
  return <TunerPage />;
}
