"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import CountUp from "./CountUp";
import { useMetrics } from "../hooks/useMetrics";

// Each metric fades in STAGGER ms after the one above it, sliding SLIDE px in from the left, and
// its number counts up as it appears. The landing headline (Slogan) uses the same reveal, from
// the right.
export const REVEAL = { stagger: 220, fade: 0.7, slide: 16, ease: [0.22, 1, 0.36, 1] } as const;
const { stagger: STAGGER, fade: FADE } = REVEAL;
const COUNT = 1600; // ms

/**
 * The metrics (the same Sanity data as MetricSection), stacked over the right of the landing
 * video. Once `play` is true (the video is showing) they fade in one after another, each sliding
 * in a little from the left as its number counts up. With reduced
 * motion the final numbers simply appear. Shown from lg: below that the headline needs the width.
 */
export default function LandingMetrics({ play }: { play: boolean }) {
  const metrics = useMetrics().slice(0, 3);
  const reduceMotion = !!useReducedMotion();

  return (
    <dl className="landing-metrics" aria-label="In numbers">
      {metrics.map((metric, i) => (
        <motion.div
          key={metric.id}
          className="landing-metric"
          initial={false}
          animate={play || reduceMotion ? { opacity: 1, x: 0 } : { opacity: 0, x: -REVEAL.slide }}
          transition={reduceMotion ? { duration: 0 } : { duration: FADE, delay: (i * STAGGER) / 1000, ease: REVEAL.ease }}
        >
          <dt className="landing-metric-label">{metric.title}</dt>
          <dd className="landing-metric-number">
            <DelayedCount metric={metric} delay={i * STAGGER} play={play} instant={reduceMotion} />
          </dd>
        </motion.div>
      ))}
    </dl>
  );
}

function DelayedCount({
  metric,
  delay,
  play,
  instant,
}: {
  metric: { number: number; isPlused: boolean };
  delay: number;
  play: boolean;
  instant: boolean;
}) {
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (!play || instant) return;
    const timer = window.setTimeout(() => setStarted(true), delay);
    return () => window.clearTimeout(timer);
  }, [play, instant, delay]);

  if (instant) return <>{`${metric.number.toLocaleString()}${metric.isPlused ? "+" : ""}`}</>;
  return <CountUp target={metric.number} duration={COUNT} isPlused={metric.isPlused} shouldStart={started} />;
}
