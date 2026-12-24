"use client";

import { useEffect, useState } from "react";

// Kept for the whole visit, so returning to a gallery page doesn't refetch it.
const cache = new Map<string, unknown[]>();

/** Safety cap on pages fetched, in case an API response never reports the last page. */
const MAX_PAGES = 50;

/**
 * Fetches every page of a paginated `/api/*` list (`{ docs, hasNextPage }`).
 * Returns null while loading; an empty array if the list is empty or the request fails.
 */
export function usePagedMedia<T>(url: string): T[] | null {
  const [items, setItems] = useState<T[] | null>(() => (cache.get(url) as T[] | undefined) ?? null);

  useEffect(() => {
    if (cache.has(url)) return;
    let cancelled = false;

    (async () => {
      const all: T[] = [];
      try {
        for (let page = 1; page <= MAX_PAGES; page++) {
          const res = await fetch(`${url}${url.includes("?") ? "&" : "?"}page=${page}`);
          const data: { docs?: T[]; hasNextPage?: boolean } = await res.json();
          all.push(...(data.docs ?? []));
          if (!data.hasNextPage || !data.docs?.length) break;
        }
        cache.set(url, all);
      } catch (error) {
        console.error(`Error fetching ${url}:`, error);
      }
      if (!cancelled) setItems(all);
    })();

    return () => {
      cancelled = true;
    };
  }, [url]);

  return items;
}

/** Case-insensitive category filter; "All" keeps everything. */
export function filterByCategory<T extends { category: string }>(items: T[], category: string): T[] {
  if (!category || category === "All") return items;
  const wanted = category.toLowerCase();
  return items.filter((item) => item.category.toLowerCase().includes(wanted));
}
