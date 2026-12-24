"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { getSmoothScroll, setSmoothScroll } from "../lib/smoothScroll";

// How far the scroll position closes the gap to its target each frame (0–1). Lower is longer
// and softer deceleration; Lenis's default is 0.1.
const LERP = 0.1;

/**
 * Decelerated ("buttery") mouse-wheel and trackpad scrolling for the whole site, via Lenis.
 * Lenis moves the real window scroll position, so scroll listeners, sticky elements, the navbar
 * and the parallax all keep working. Touch scrolling stays native, and it is off entirely when
 * the visitor prefers reduced motion. Renders nothing.
 */
export default function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lenis: Lenis | null = null;

    const sync = () => {
      if (media.matches) {
        lenis?.destroy();
        lenis = null;
      } else if (!lenis) {
        lenis = new Lenis({ lerp: LERP, smoothWheel: true, autoRaf: true });
      }
      setSmoothScroll(lenis);
    };
    sync();
    media.addEventListener("change", sync);

    return () => {
      media.removeEventListener("change", sync);
      lenis?.destroy();
      setSmoothScroll(null);
    };
  }, []);

  // Next.js resets the scroll position on navigation; jump Lenis there too, so an unfinished
  // glide from the previous page doesn't carry on into the new one.
  useEffect(() => {
    getSmoothScroll()?.scrollTo(window.scrollY, { immediate: true, force: true });
  }, [pathname]);

  return null;
}
