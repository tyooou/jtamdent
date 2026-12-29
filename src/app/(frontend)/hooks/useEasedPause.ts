"use client";

import { useEffect, useRef, type FocusEvent, type RefObject } from "react";

// How long the slow-down to a stop, and the speed-up again, take.
const EASE_MS = 700;

/**
 * Eases the CSS animation on `ref`'s element to a speed (playbackRate) of 0 or 1, instead of
 * pausing it outright, for the looping strips (testimonials, company logos). Returns the pointer
 * and focus handlers to spread on the strip.
 */
export function useEasedPause(ref: RefObject<HTMLElement | null>) {
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const easeTo = (target: number) => {
    const animation = ref.current?.getAnimations()[0];
    if (!animation) return;
    cancelAnimationFrame(frame.current);
    const from = animation.playbackRate;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min((now - start) / EASE_MS, 1);
      const eased = 1 - (1 - t) ** 3; // ease out: quick at first, settling gently
      animation.playbackRate = from + (target - from) * eased;
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  return {
    onPointerEnter: () => easeTo(0),
    onPointerLeave: () => easeTo(1),
    onFocus: () => easeTo(0),
    onBlur: (event: FocusEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) easeTo(1);
    },
  };
}
