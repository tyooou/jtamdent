import type { SyntheticEvent } from "react";
import { getSmoothScroll } from "./smoothScroll";

const prevent = (e: SyntheticEvent) => e.preventDefault();

/** Spread onto portfolio images to block right-click saving and drag-and-drop. */
export const protectImage = {
  onContextMenu: prevent,
  onDragStart: prevent,
  draggable: false,
} as const;

/**
 * Smooth-scrolls to an element by id. The offset for the fixed navbar comes from each
 * section's `scroll-margin-top` (`scroll-mt-*` classes). Returns false if the element isn't
 * on the page yet.
 */
export function scrollToSection(id: string): boolean {
  const element = document.getElementById(id);
  if (!element) return false;
  const lenis = getSmoothScroll();
  if (lenis) {
    // Lenis applies the element's scroll-margin-top itself, like scrollIntoView.
    lenis.scrollTo(element);
  } else {
    element.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  return true;
}
