"use client";

import { useEffect, useRef, type FocusEvent, type RefObject } from "react";

// How long the slow-down to a stop, and the speed-up again, take.
const EASE_MS = 700;

/**
 * Eases looping CSS animations to a speed (playbackRate) of 0 or 1, instead of pausing them
 * outright, for the looping strips (testimonials, company logos, Recent Work). `target` is the
 * animated element (its first animation is eased) or a function returning the animations to ease
 * together (the company logos' two rows). Returns the pointer and focus handlers to spread on the
 * strip.
 */
export function useEasedPause(target: RefObject<HTMLElement | null> | (() => Animation[])) {
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const easeTo = (rate: number) => {
    const animations =
      typeof target === "function" ? target() : [target.current?.getAnimations?.()[0]].filter((a): a is Animation => !!a);
    if (animations.length === 0) return;
    cancelAnimationFrame(frame.current);
    const from = animations.map((a) => a.playbackRate);
    let start = -1;
    const step = (now: number) => {
      if (start < 0) start = now;
      const t = Math.min((now - start) / EASE_MS, 1);
      const eased = 1 - (1 - t) ** 3; // ease out: quick at first, settling gently
      animations.forEach((a, i) => {
        a.playbackRate = from[i] + (rate - from[i]) * eased;
      });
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
