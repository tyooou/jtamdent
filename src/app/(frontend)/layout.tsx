import type { Metadata } from "next";
import { interTight } from "./font";
import "./globals.css";
import { siteMetadata } from "./lib/metadata";
import PageTransition from "./components/PageTransition";
import PersistentLandingVideo from "./components/PersistentLandingVideo";
import SmoothScroll from "./components/SmoothScroll";
import { SpeedInsights } from "@vercel/speed-insights/next"
import { Analytics } from "@vercel/analytics/next"

export const metadata: Metadata = siteMetadata;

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
