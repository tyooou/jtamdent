"use client";

import { useCallback, useState } from "react";

/**
 * Which image (or video) URLs have finished loading, for skeleton placeholders (.img-skeleton in
 * globals.css): `loaded(url)` is true once `markLoaded(url)` has run, from an onLoad (or onError,
 * so a broken image doesn't shimmer forever). Keyed by URL, so copies of the same card (the
 * looping carousels) share it.
 */
export function useLoaded() {
  const [urls, setUrls] = useState<ReadonlySet<string>>(() => new Set());
  const markLoaded = useCallback(
    (url: string) => setUrls((prev) => (prev.has(url) ? prev : new Set(prev).add(url))),
    [],
  );
  const loaded = useCallback((url: string | null | undefined) => !!url && urls.has(url), [urls]);
  return { loaded, markLoaded };
}
