import type { Metadata } from "next";
import { interTight } from "./font";
import "./globals.css";
import PageTransition from "./components/PageTransition";
import PersistentLandingVideo from "./components/PersistentLandingVideo";
import SmoothScroll from "./components/SmoothScroll";
import { SpeedInsights } from "@vercel/speed-insights/next"
import { Analytics } from "@vercel/analytics/next"

const TITLE = "jtamdent - Dental Photography & Videography";
const DESCRIPTION = "Dental content simplified.";

export const metadata: Metadata = {
  // Link previews (LinkedIn, iMessage, Facebook) need absolute image URLs; this makes them so.
  metadataBase: new URL("https://www.jtamdent.com.au"),
  title: TITLE,
  description: DESCRIPTION,
  icons: { icon: { url: "/favicon.svg", type: "image/svg+xml" } },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "jtamdent",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "Dental content simplified. Where every smile gets the spotlight." }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/og-image.jpg"] },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // interTight.variable only defines --font-inter-tight (the non-Apple fallback); the font stack
    // itself is --font-sans in globals.css.
    <html lang="en" className={interTight.variable}>
      <body className="selection:bg-transparent selection:text-inherit">
        <SmoothScroll />
        <PersistentLandingVideo />
        <PageTransition>{children}</PageTransition>
        <SpeedInsights/>
        <Analytics />
      </body>
    </html>
  );
}
