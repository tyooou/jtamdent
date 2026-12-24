import type Lenis from "lenis";

/**
 * The page's Lenis instance (eased wheel scrolling), set by SmoothScroll in the layout. Null
 * before it mounts, on the server, and when the visitor prefers reduced motion; callers then
 * fall back to native scrolling.
 */
let instance: Lenis | null = null;

export function setSmoothScroll(lenis: Lenis | null) {
  instance = lenis;
}

export function getSmoothScroll(): Lenis | null {
  return instance;
}

/** Pause smooth scrolling (and page scrolling) while an overlay such as the lightbox is open. */
export function pauseSmoothScroll() {
  instance?.stop();
}

export function resumeSmoothScroll() {
  instance?.start();
}
