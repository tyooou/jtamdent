"use client";

import { useEffect, useRef, type ElementType } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useScroll,
  useTransform,
  type MotionStyle,
  type MotionValue,
} from "framer-motion";

type Tag = "p" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "div" | "span" | "blockquote";

type Props = {
  text: string;
  as?: Tag;
  /** "scroll": follows the scrollbar both ways. "once": plays when 40% of it is in view. */
  mode?: "scroll" | "once";
  /** Seconds, for mode="once". */
  duration?: number;
  className?: string;
  /** Text not reached yet. */
  dimColor?: string;
  /** Text the glint has passed. */
  litColor?: string;
  /** The narrow bright band. */
  glintColor?: string;
  /** The soft edge trailing the glint. */
  edgeColor?: string;
};

// The glint's shape, in em so it scales with the text: the bright band, the pale edge trailing
// it, and the fade into the lit colour behind. It travels from MARGIN before the text (all dim
// at 0) to MARGIN past it (all lit at 1), so no tint is left on the first or last letter.
const GLINT_LEAD = 0.25; // em from the glint's peak to the dim text ahead
const GLINT_PEAK = 0.15; // em the peak stays at full brightness
const EDGE_AT = 1.1; // em behind the peak where the edge colour sits
const LIT_AT = 2.6; // em behind the peak where the text is fully lit
const MARGIN = 0.25; // em

const gradient = (p: number, dim: string, lit: string, glint: string, edge: string) => {
  // The peak's position along the text, which for an inline span runs line after line.
  const from = -(GLINT_LEAD + MARGIN);
  const peak = `calc(${from}em + ${p} * (100% + ${GLINT_LEAD + LIT_AT + 2 * MARGIN}em))`;
  return `linear-gradient(90deg, ${lit} 0, ${lit} calc(${peak} - ${LIT_AT}em), ${edge} calc(${peak} - ${EDGE_AT}em), ${glint} calc(${peak} - ${GLINT_PEAK}em), ${glint} ${peak}, ${dim} calc(${peak} + ${GLINT_LEAD}em), ${dim} 100%)`;
};

/**
 * Text that starts dimmed and is lit by a glassy glint travelling through it in reading order,
 * line by line, as the visitor scrolls (or once, on view). One linear-gradient on an inline span,
 * clipped to the text: an inline element's background runs across its lines as if they were one
 * long line, so the glint finishes each line before starting the next. Progress is a motion value
 * turned straight into the gradient, so scrolling doesn't re-render. With reduced motion the text
 * is shown fully lit (in CSS, so server and client render the same). Styles: `.glass-text-reveal`
 * in globals.css. Colour defaults suit a dark background.
 */
export default function GlassTextReveal({
  text,
  as = "p",
  mode = "scroll",
  duration = 1.5,
  className,
  dimColor = "rgb(255 255 255 / 0.2)",
  litColor = "rgb(244 244 240 / 0.88)",
  glintColor = "#ffffff",
  // Grey, not tinted: a monochrome glint.
  edgeColor = "rgb(176 176 176 / 0.95)",
}: Props) {
  const ref = useRef<HTMLElement>(null);
  const Element = as as ElementType;

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.8", "end 0.4"] });
  const played = useMotionValue(0);
  const inView = useInView(ref, { amount: 0.4, once: true });

  useEffect(() => {
    if (mode !== "once" || !inView) return;
    const controls = animate(played, 1, { duration, ease: [0.4, 0, 0.2, 1] });
    return () => controls.stop();
  }, [mode, inView, played, duration]);

  const progress: MotionValue<number> = mode === "once" ? played : scrollYProgress;
  const backgroundImage = useTransform(progress, (p) =>
    gradient(Math.min(Math.max(p, 0), 1), dimColor, litColor, glintColor, edgeColor),
  );

  return (
    <Element ref={ref} className={className}>
      <motion.span
        className="glass-text-reveal"
        // The lit colour as a variable too, for the reduced-motion style.
        style={{ backgroundImage, "--glass-text-lit": litColor } as MotionStyle}
      >
        {text}
      </motion.span>
    </Element>
  );
}
