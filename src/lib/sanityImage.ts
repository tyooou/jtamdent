/** Widths offered to the browser in `srcset`; it picks one per layout size and pixel density. */
export const SRCSET_WIDTHS = [400, 800, 1200, 1600, 2400];

const isSanityImage = (url: string) => url.startsWith("https://cdn.sanity.io/images/");

/**
 * Resized, re-encoded version of a Sanity image via its image pipeline (WebP/AVIF where the
 * browser supports it). Asset URLs otherwise serve the full-size original upload. Other URLs
 * are returned unchanged.
 */
export function sanityImageUrl(url: string, width: number, quality = 75): string {
  if (!isSanityImage(url)) return url;
  const resized = new URL(url);
  resized.searchParams.set("w", String(Math.round(width)));
  resized.searchParams.set("q", String(quality));
  resized.searchParams.set("fit", "max");
  resized.searchParams.set("auto", "format");
  return resized.toString();
}

/** `srcset` candidates for a Sanity image, never wider than the original. */
export function sanityImageSrcSet(url: string, width: number, height: number) {
  if (!isSanityImage(url) || !width || !height) return undefined;
  const widths = SRCSET_WIDTHS.filter((w) => w < width).concat(width);
  return widths.map((w) => ({ src: sanityImageUrl(url, w), width: w, height: Math.round((height * w) / width) }));
}
