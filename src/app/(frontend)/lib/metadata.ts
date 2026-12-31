import type { Metadata } from "next";

/** The home page's title, and the name after every other page's title ("Videography | jtamdent"). */
export const SITE_TITLE = "jtamdent - Dental Photography & Videography";
export const SITE_DESCRIPTION = "Dental photography and videography for dental practices, brands and educators.";

const SHARE_IMAGE = {
  url: "/og-image.jpg",
  width: 1200,
  height: 630,
  alt: "Dental content simplified. Where every smile gets the spotlight.",
};

/** The search and link-preview fields shared by every page, for the frontend layout. */
export const siteMetadata: Metadata = {
  // Link previews (LinkedIn, iMessage, Facebook) need absolute image URLs; this makes them so.
  metadataBase: new URL("https://www.jtamdent.com.au"),
  title: { default: SITE_TITLE, template: "%s | jtamdent" },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  icons: { icon: { url: "/favicon.svg", type: "image/svg+xml" } },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "jtamdent",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [SHARE_IMAGE],
  },
  twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION, images: [SHARE_IMAGE.url] },
};

/**
 * A page's own title and description: what Google shows in its results, and what link previews
 * show. Next replaces `openGraph` and `twitter` whole rather than merging them with the layout's,
 * so they're rebuilt here with the shared image.
 */
export function pageMetadata(title: string, description: string, path: string): Metadata {
  const fullTitle = `${title} | jtamdent`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", url: path, siteName: "jtamdent", title: fullTitle, description, images: [SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [SHARE_IMAGE.url] },
  };
}
