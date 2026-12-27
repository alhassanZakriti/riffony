import { ContactPage } from "@/features/contact/contact-page";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/contact");

export default function Page() {
  return <ContactPage />;
}
