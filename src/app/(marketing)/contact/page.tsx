import type { Metadata } from "next";
import { ContactPage } from "@/features/contact/contact-page";
import { BRAND } from "@/lib/product/brand";

export const metadata: Metadata = {
  title: "Contact",
  description: `Questions, problems and ideas about ${BRAND.name}. Email ${BRAND.contactEmail}.`,
};

export default function Page() {
  return <ContactPage />;
}
