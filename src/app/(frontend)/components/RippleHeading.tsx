"use client";

import { Fragment, useRef, useState, type ElementType } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

type Props = {
  /** The heading, split on spaces. */
  text: string;
  /** Words (as written in `text`, punctuation included) that bounce. */
  bounce: string[];
  as?: "h1" | "h2" | "h3" | "p";
  className?: string;
};

// Each bouncing letter starts LETTER_DELAY after the one before it, so the bounce ripples through
// the words in reading order; the next bouncing word picks up where the last left off.
const LETTER_DELAY = 0.035; // s
const BOUNCE = 0.7; // s for one letter's bounce
// Up, back down past rest, then a smaller rebound, as fractions of the font size.
const PATH = ["0em", "-0.28em", "0.04em", "-0.08em", "0em"];

/**
 * A heading where some words bounce letter by letter in a ripple, each time it scrolls into view
 * (from above or below) and whenever it is hovered. The other words stay still. Screen readers get the plain
 * text (aria-label); the letters are visual only. With reduced motion nothing moves.
 */
export default function RippleHeading({
  text,
  bounce,
  as = "h2",
  className,
}: Props) {
  const ref = useRef<HTMLHeadingElement>(null);
  // Not `once`: leaving the screen resets the letters, and coming back (scrolling up or down)
  // plays the ripple again.
  const inView = useInView(ref, { amount: 0.6 });
  const reduceMotion = useReducedMotion();
  // Bumped on hover to replay the ripple (it keys the animation).
  const [round, setRound] = useState(0);
  const Element = as as ElementType;
  const play = inView && !reduceMotion;

  let letterIndex = 0;
  const words = text.split(" ");

  return (
    <Element
      ref={ref}
      className={className}
      aria-label={text}
      onMouseEnter={() => play && setRound((r) => r + 1)}
    >
      <span aria-hidden="true">
        {words.map((word, w) => {
          const space = w < words.length - 1 ? " " : "";
          if (!bounce.includes(word))
            return <span key={w}>{word + space}</span>;
          return (
            // Kept together so a bouncing word never breaks across lines. The space goes after it,
            // outside: inside an inline-block a trailing space would be dropped.
            <Fragment key={w}>
              <span className="inline-block whitespace-nowrap">
                {[...word].map((letter) => {
                  const delay = letterIndex++ * LETTER_DELAY;
                  return (
                    <motion.span
                      key={`${round}-${letterIndex}`}
                      className="inline-block"
                      initial={{ y: "0em" }}
                      animate={play ? { y: PATH } : { y: "0em" }}
                      transition={{
                        duration: BOUNCE,
                        delay,
                        ease: "easeOut",
                        times: [0, 0.3, 0.6, 0.8, 1],
                      }}
                    >
                      {letter}
                    </motion.span>
                  );
                })}
              </span>
              {space}
            </Fragment>
          );
        })}
      </span>
    </Element>
  );
}
