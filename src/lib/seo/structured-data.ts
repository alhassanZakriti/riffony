import { BRAND } from "@/lib/product/brand";
import { absoluteUrl, publicPage, shareImage, type PublicPath } from "./pages";

/*
 * Facts about the site for search engines. Only what a visitor can also see on the page:
 * no ratings, reviews or user numbers.
 */

const organizationId = `${BRAND.url}/#organization`;

/** Who runs the site, the site itself, and the app. For the homepage. */
export const siteData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": organizationId,
      name: BRAND.name,
      url: BRAND.url,
      logo: absoluteUrl(BRAND.iconSrc),
      email: BRAND.contactEmail,
    },
    {
      "@type": "WebSite",
      "@id": `${BRAND.url}/#website`,
      name: BRAND.name,
      url: BRAND.url,
      inLanguage: "en",
      publisher: { "@id": organizationId },
    },
    {
      "@type": "WebApplication",
      name: BRAND.name,
      url: BRAND.url,
      description: publicPage("/").description,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript",
      // The pricing page says the same: free while in early access.
      offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
      publisher: { "@id": organizationId },
    },
  ],
};

/** The same trail the page shows, from Home to the page itself. */
export const breadcrumbData = (trail: PublicPath[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: trail.map((p, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: publicPage(p).name,
    item: absoluteUrl(p),
  })),
});

/** An article, with the heading and date the page shows. */
export const articleData = (path: PublicPath, headline: string) => ({
  "@context": "https://schema.org",
  "@type": "Article",
  headline,
  description: publicPage(path).description,
  image: absoluteUrl(shareImage(path)),
  dateModified: publicPage(path).updated,
  mainEntityOfPage: absoluteUrl(path),
  inLanguage: "en",
  author: { "@type": "Organization", "@id": organizationId, name: BRAND.name, url: BRAND.url },
  publisher: { "@type": "Organization", "@id": organizationId, name: BRAND.name, url: BRAND.url },
});
