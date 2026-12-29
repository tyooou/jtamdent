"use client";

import { motion, useReducedMotion } from "framer-motion";
import { REVEAL } from "./LandingMetrics";

/**
 * The headline over the landing video. Once `play` is true (the video is showing) its two lines
 * fade in one after the other, sliding in a little from the right: the metrics' reveal
 * (LandingMetrics), in the opposite direction. With reduced motion they're simply there.
 */
export default function Slogan({ play = true }: { play?: boolean }) {
  const reduceMotion = !!useReducedMotion();
  const line = (i: number) => ({
    initial: false as const,
    animate: play || reduceMotion ? { opacity: 1, x: 0 } : { opacity: 0, x: REVEAL.slide },
    transition: reduceMotion ? { duration: 0 } : { duration: REVEAL.fade, delay: (i * REVEAL.stagger) / 1000, ease: REVEAL.ease },
  });
  return (
    <div data-landing-slogan className="gap-2 md:gap-3 flex flex-col text-left">
      {/* -ml-[0.04em] cancels the font's built-in space before the "D", which grows with the
          size, so the letters (not just the box) line up with the navbar logo. */}
      <motion.h1 {...line(0)} className="-ml-[0.04em] text-6xl md:text-7xl xl:text-8xl font-bold leading-tight">
        Dental content simplified.
      </motion.h1>
      <motion.h2 {...line(1)} className="text-xl md:text-2xl xl:text-4xl font-bold leading-tight text-zinc-200 mt-0">
        Where every smile gets the spotlight.
      </motion.h2>
    </div>
  );
}
