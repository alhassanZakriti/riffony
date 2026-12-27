import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { AppProviders } from "@/components/providers/app-providers";
import { BRAND } from "@/lib/product/brand";
import { TITLE_SUFFIX } from "@/lib/seo/pages";
import "./globals.css";
import "./motion.css";

/** One family, two widths: normal for text, wide for headings and scores. */
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.url),
  title: {
    default: BRAND.name,
    template: `%s${TITLE_SUFFIX}`,
  },
  description: `${BRAND.description} Plus a free daily musical puzzle.`,
  applicationName: BRAND.name,
  icons: {
    icon: [
      { url: "/icon.png", type: "image/png", sizes: "any" },
      { url: BRAND.iconSrc, type: "image/png" },
    ],
    apple: "/apple-icon.png",
  },
  openGraph: {
    title: BRAND.name,
    description: "Train your musical reflexes. Master your instrument. Play today’s puzzle.",
    type: "website",
    siteName: BRAND.name,
  },
  twitter: {
    card: "summary_large_image",
    title: BRAND.name,
    description: "Train your musical reflexes. Master your instrument.",
  },
};

export const viewport: Viewport = {
  themeColor: "#08080a",
  colorScheme: "dark light",
};

const themeBoot = `(function(){try{var k='riffony';var raw=localStorage.getItem(k)||localStorage.getItem('musical-reflex');var theme='dark';var reduced=false;if(raw){var p=JSON.parse(raw);var s=(p.state&&p.state.settings)||p.settings;if(s){theme=s.theme||'dark';reduced=!!s.reducedMotion;}}if(theme==='system'){theme=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';}document.documentElement.dataset.theme=theme;document.documentElement.dataset.reducedMotion=reduced?'true':'false';}catch(e){document.documentElement.dataset.theme='dark';}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${archivo.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
