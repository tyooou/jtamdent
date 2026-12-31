import type { Metadata } from "next";
import { pageMetadata } from "../lib/metadata";

// The page is a client component, which can't export metadata, so it lives here. The page is
// only for people following an email's unsubscribe link, so it's kept out of search results.
export const metadata: Metadata = {
  ...pageMetadata("Unsubscribe", "Unsubscribe from jtamdent's mailing list.", "/unsubscribe"),
  robots: { index: false, follow: true },
};

export default function UnsubscribeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
