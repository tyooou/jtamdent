"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { sanityImageUrl } from "@/lib/sanityImage";
import { refreshGlass } from "../hooks/useLiquidGlass";

type Testimonial = {
  id: string;
  name: string;
  role: string | null;
  linkedin: string | null;
  quote: string;
  photoUrl: string | null;
  imageUrl: string | null;
  imageFocus: { x: number; y: number } | null;
};

// Moves on by one card every ADVANCE_MS, sliding for SLIDE_MS, and pauses while the visitor is
// hovering over or focused inside it. The track holds a copy of the first cards after the last,
// so it can keep sliding forward: once it reaches the copy it jumps back to the real cards,
// which look identical, without animating.
const ADVANCE_MS = 6000;
const SLIDE_MS = 900;
const GAP = 24; // px between cards

// Large photo cards: one at a time on phones, two side by side from md.
const perViewFor = (width: number) => (width < 768 ? 1 : 2);

/**
 * Testimonials from Sanity (`testimonial` documents): a slowly advancing, looping carousel of
 * photo cards, each with the quote on one frosted glass panel and the person below it on another,
 * and arrows and dots underneath. Renders nothing until there
 * is at least one testimonial. The navbar's "Testimonials" link scrolls to its id.
 */
export default function TestimonialsSection() {
  const [items, setItems] = useState<Testimonial[]>([]);
  const [perView, setPerView] = useState(3);
  // Index of the first visible card in the track; n means the copy of card 0.
  const [pos, setPos] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const reduceMotion = useReducedMotion();
  // Where to slide to once a jump (made without animating) has been painted.
  const pendingRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/testimonials?limit=20")
      .then((res) => (res.ok ? res.json() : { docs: [] }))
      .then((data: { docs?: Testimonial[] }) => {
        if (!cancelled) setItems(data.docs ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const update = () => setPerView(perViewFor(window.innerWidth));
    const frame = requestAnimationFrame(update);
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", update);
    };
  }, []);

  const n = items.length;
  const view = Math.min(perView, n);
  const loops = n > view;
  // The visible window never shows more than one full set, so this many copies suffices.
  const track = loops ? [...items, ...items.slice(0, view)] : items;
  const active = n ? pos % n : 0;

  const next = useCallback(() => {
    if (!loops) return;
    if (reduceMotion) setPos((p) => (p + 1) % n);
    else {
      setAnimate(true);
      setPos((p) => Math.min(p + 1, n));
    }
  }, [loops, n, reduceMotion]);

  const prev = useCallback(() => {
    if (!loops) return;
    if (reduceMotion) setPos((p) => (p - 1 + n) % n);
    else if (pos === 0) {
      // Jump to the copy of card 0 at the end, then slide back from there.
      pendingRef.current = n - 1;
      setAnimate(false);
      setPos(n);
    } else {
      setAnimate(true);
      setPos((p) => p - 1);
    }
  }, [loops, n, pos, reduceMotion]);

  const goTo = (i: number) => {
    setAnimate(!reduceMotion);
    setPos(i);
  };

  // After a jump has been painted without a transition, turn transitions back on (two frames, so
  // the browser has applied the jump first) and make any slide that was waiting for it.
  useEffect(() => {
    if (animate) return;
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => {
        setAnimate(true);
        if (pendingRef.current !== null) {
          setPos(pendingRef.current);
          pendingRef.current = null;
        }
      });
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [animate]);

  // Autoplay: restart the countdown after every move, so a click never gets skipped past at once.
  useEffect(() => {
    if (!loops || paused || reduceMotion) return;
    const timer = window.setTimeout(next, ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [loops, paused, reduceMotion, next, pos]);

  // Don't move on while the tab is in the background.
  useEffect(() => {
    const onVisibility = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  if (n === 0) return null;

  const onTransitionEnd = (event: React.TransitionEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (pos >= n) {
      setAnimate(false);
      setPos(0);
    }
    // The slide changes no DOM the navbar glass watches, so tell it to re-photograph the cards.
    refreshGlass(event.currentTarget);
  };

  return (
    <section
      id="testimonials"
      aria-roledescription="carousel"
      aria-label="Testimonials"
      // As wide as the company logo strip (120px in from each side; 40px on phones).
      className="scroll-mt-16 md:scroll-mt-28 px-10 sm:px-[120px] py-10 md:py-16 text-black"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <div className="text-center mb-2">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-3 md:mb-2">Testimonials</h2>
        <p className="text-base sm:text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
          What dental professionals say about working with us.
        </p>
      </div>

      {/* Padding (not margin) so the cards' shadows aren't clipped by overflow-hidden. */}
      <ParallaxViewport className="overflow-hidden px-3 py-10 -mx-3">
        <div
          className="flex"
          aria-live={paused || reduceMotion ? "polite" : "off"}
          style={{
            gap: GAP,
            transform: `translateX(calc(${-pos} * (100% + ${GAP}px) / ${view}))`,
            transition: animate && !reduceMotion ? `transform ${SLIDE_MS}ms cubic-bezier(0.32, 0.72, 0, 1)` : "none",
          }}
          onTransitionEnd={onTransitionEnd}
        >
          {track.map((item, i) => {
            const copy = i >= n;
            return (
              <div
                key={copy ? `${item.id}-copy` : item.id}
                className="testimonial-slide"
                style={{ flex: `0 0 calc((100% - ${(view - 1) * GAP}px) / ${view})` }}
                role={copy ? undefined : "group"}
                aria-roledescription={copy ? undefined : "slide"}
                aria-label={copy ? undefined : `${i + 1} of ${n}`}
                aria-hidden={copy || undefined}
              >
                <TestimonialCard item={item} copy={copy} />
              </div>
            );
          })}
        </div>
      </ParallaxViewport>

      {loops && (
        <div className="flex items-center justify-center gap-4">
          <button type="button" className="testimonial-arrow" onClick={prev} aria-label="Previous testimonial">
            <Chevron direction="left" />
          </button>
          <div className="flex items-center gap-2">
            {items.map((item, i) => (
              <button
                key={item.id}
                type="button"
                className="testimonial-dot"
                onClick={() => goTo(i)}
                aria-label={`Show testimonial ${i + 1} of ${n}`}
                aria-current={i === active || undefined}
              />
            ))}
          </div>
          <button type="button" className="testimonial-arrow" onClick={next} aria-label="Next testimonial">
            <Chevron direction="right" />
          </button>
        </div>
      )}
    </section>
  );
}

// How far the background photos drift either way while the carousel crosses the screen, as a share
// of a card's height. .parallax-media zooms them in enough to cover it.
const PARALLAX = 5; // %

// The carousel's viewport, which also drives the photos' parallax: its scroll progress goes
// straight to --parallax-y, so scrolling doesn't re-render. Its own component so useScroll's
// target is always mounted (the section renders nothing until there are testimonials).
function ParallaxViewport({ className, children }: { className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    ref.current?.style.setProperty("--parallax-y", `${((v - 0.5) * 2 * PARALLAX).toFixed(2)}%`);
  });
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

// `copy`: one of the duplicate cards that let the carousel loop, hidden from assistive technology,
// so its link is taken out of the tab order too.
function TestimonialCard({ item, copy }: { item: Testimonial; copy: boolean }) {
  const position = item.imageFocus ? `${item.imageFocus.x * 100}% ${item.imageFocus.y * 100}%` : "50% 50%";
  return (
    <figure className="testimonial-card">
      {/* The background photo (dark grey without one). Decorative: the quote says it all.
          crossOrigin for an SVG upload, which loads straight from Sanity (see CLAUDE.md). */}
      {item.imageUrl && (
        // The parallax drift moves this layer (see ParallaxViewport).
        <div className="parallax-media absolute inset-0">
          <Image
            src={item.imageUrl}
            alt=""
            crossOrigin="anonymous"
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover select-none"
            style={{ objectPosition: position }}
          />
        </div>
      )}
      <blockquote className="testimonial-glass testimonial-quote">
        <svg className="mb-3 h-5 w-5 text-white/60" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M9.5 6C6.5 6 4 8.6 4 11.8V18h6v-6H7.1c.1-1.8 1.3-3 2.9-3.2L9.5 6Zm10 0c-3 0-5.5 2.6-5.5 5.8V18h6v-6h-2.9c.1-1.8 1.3-3 2.9-3.2L19.5 6Z" />
        </svg>
        <p className="text-base md:text-lg leading-relaxed">{item.quote}</p>
      </blockquote>
      <figcaption className="testimonial-glass testimonial-person">
        {item.photoUrl ? (
          // Through next/image, so a photo is served same-origin and the navbar glass's snapshot
          // of the card includes it. next/image doesn't optimise SVGs, though: an SVG upload is
          // loaded straight from Sanity, and without crossOrigin it would taint the glass's canvas
          // (Safari then refuses to render it: "SecurityError: The operation is insecure").
          <Image
            src={sanityImageUrl(item.photoUrl, 160)}
            alt=""
            crossOrigin="anonymous"
            width={44}
            height={44}
            className="h-11 w-11 shrink-0 rounded-full object-cover"
          />
        ) : (
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20 text-sm font-medium text-white"
            aria-hidden="true"
          >
            {initials(item.name)}
          </span>
        )}
        <span className="min-w-0">
          {item.linkedin ? (
            <a
              href={item.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={copy ? -1 : undefined}
              className="testimonial-name block text-base font-semibold text-white truncate"
            >
              {item.name}
              <span className="sr-only"> on LinkedIn (opens in a new tab)</span>
            </a>
          ) : (
            <span className="block text-base font-semibold text-white truncate">{item.name}</span>
          )}
          {item.role && <span className="block text-sm text-white/70 truncate">{item.role}</span>}
        </span>
      </figcaption>
    </figure>
  );
}

const initials = (name: string) =>
  name
    .replace(/^(dr|prof)\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={direction === "left" ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
    </svg>
  );
}
