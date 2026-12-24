export const VIMEO_URL_PATTERN = /(?:vimeo\.com\/|player\.vimeo\.com\/video\/)(\d+)/;

export function vimeoId(url: string): string | null {
  return url.match(VIMEO_URL_PATTERN)?.[1] ?? null;
}

export function vimeoEmbedUrl(url: string, { autoplay = false } = {}): string {
  const id = vimeoId(url);
  if (!id) return url;
  const params = new URLSearchParams({ title: "0", byline: "0", portrait: "0", badge: "0", autopause: "0" });
  if (autoplay) params.set("autoplay", "1");
  return `https://player.vimeo.com/video/${id}?${params}`;
}

/**
 * Thumbnail URL from Vimeo's public oEmbed API, or null if Vimeo can't be reached or doesn't
 * know the video. Responses are kept in Next's data cache for a day.
 */
export async function vimeoThumbnail(url: string, width = 640): Promise<string | null> {
  const id = vimeoId(url);
  if (!id) return null;
  try {
    const oembed = new URL("https://vimeo.com/api/oembed.json");
    oembed.searchParams.set("url", `https://vimeo.com/${id}`);
    oembed.searchParams.set("width", String(width));
    const res = await fetch(oembed, { next: { revalidate: 86_400 }, signal: AbortSignal.timeout(3_000) });
    if (!res.ok) return null;
    const data = (await res.json()) as { thumbnail_url?: unknown };
    return typeof data.thumbnail_url === "string" ? data.thumbnail_url : null;
  } catch {
    return null;
  }
}
