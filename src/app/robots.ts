import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo/pages";

/** Nothing is blocked: pages that shouldn't be listed say so themselves, which only works if they can be read. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: absoluteUrl("/sitemap.xml") };
}
