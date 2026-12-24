import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Footer } from "@/components/footer";
import { JsonLd } from "@/components/json-ld";
import { absoluteUrl, SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/seo";
import "./globals.css";

// Commit Mono is the single family site-wide (matching andromeda.build), so one
// loader feeds both --font-sans and --font-mono rather than shipping two faces.
const commitMono = localFont({
  src: [
    {
      path: "../fonts/CommitMono-400-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../fonts/CommitMono-700-Regular.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-mono",
  display: "swap",
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
});

export const metadata: Metadata = {
  // Lets every nested route express canonicals and images as relative paths.
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_TAGLINE} · ${SITE_NAME}`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "atproto",
    "at protocol",
    "atmosphere apps",
    "atproto analytics",
    "active users",
    "wau",
    "mau",
    "bluesky",
    "lexicon",
  ],
  authors: [{ name: "FOLK", url: "https://folk.software" }],
  creator: "FOLK",
  publisher: "FOLK",
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    url: "/",
    title: `${SITE_TAGLINE} · ${SITE_NAME}`,
    description: SITE_DESCRIPTION,
  },
  // Card type only. Setting a title/description here would be inherited by every
  // route and block Next from auto-filling twitter:* from each page's openGraph.
  twitter: { card: "summary_large_image" },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  // Records mirror other people's repos; don't let scrapers claim ownership.
  referrer: "strict-origin-when-cross-origin",
  formatDetection: { telephone: false, address: false, email: false },
};

export const viewport: Viewport = {
  themeColor: "#121113",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={commitMono.variable}>
      <body>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "WebSite",
            "@id": absoluteUrl("/#website"),
            name: SITE_NAME,
            alternateName: "folk observer",
            url: absoluteUrl("/"),
            description: SITE_DESCRIPTION,
            inLanguage: "en",
            publisher: {
              "@type": "Organization",
              name: "FOLK",
              url: "https://folk.software",
            },
          }}
        />
        {children}
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
