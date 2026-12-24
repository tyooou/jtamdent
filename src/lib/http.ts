import { NextResponse } from "next/server";

/**
 * Lets Vercel's CDN serve a response for 60s, then serve the stale copy for up to 10 minutes
 * while it refetches in the background. Studio edits therefore reach the site within about a
 * minute, and repeat visits don't each query Sanity (whose CDN is bypassed because the
 * dataset is private and reads use a token).
 */
export const PUBLIC_CACHE_CONTROL = "public, s-maxage=60, stale-while-revalidate=600";

/** JSON response that Vercel's CDN may cache. Use only for successful public reads. */
export function cachedJson(body: unknown) {
  return NextResponse.json(body, { headers: { "Cache-Control": PUBLIC_CACHE_CONTROL } });
}
