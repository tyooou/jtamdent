"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useMotionValueEvent, useScroll } from "framer-motion";
import { sanityImageUrl } from "@/lib/sanityImage";
import GlassTextReveal from "./GlassTextReveal";
import { useLoaded } from "../hooks/useLoaded";
import { useEasedPause } from "../hooks/useEasedPause";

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

// The cards drift slowly and continuously to the left, SECONDS_PER_CARD per card. The track holds
// every card twice and moves by exactly one set (.testimonial-track's animation), so it loops
// without a jump. While the visitor hovers over or focuses inside the strip it slows to a stop,
// and picks up speed again when they leave (useEasedPause).
const SECONDS_PER_CARD = 24;


/**
 * Testimonials from Sanity (`testimonial` documents): a slowly, endlessly scrolling strip of
 * photo cards running the full width of the screen, three across on large screens (two on
 * tablets, one on phones), each with the quote
 * on one frosted glass panel and the person below it on another. Above it, the Recent Work
 * header's large glint slogan. Renders nothing until there is at least one testimonial. The
 * navbar's "Testimonials" link scrolls to its id.
 */
export default function TestimonialsSection() {
  const [items, setItems] = useState<Testimonial[]>([]);
  const trackRef = useRef<HTMLUListElement>(null);
  const pause = useEasedPause(trackRef);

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

  const n = items.length;
  if (n === 0) return null;

  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-heading"
      // As wide as the company logo strip (120px in from each side; 40px on phones).
      className="scroll-mt-16 md:scroll-mt-28 px-10 sm:px-[120px] py-10 md:py-16 text-black"
    >
      {/* The Recent Work header's treatment, mirrored: the large slogan (lit by a glint as it
          scrolls into view) on the left, and a small line on the right. Stacked on phones. */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-10">
        {/* Not shown, but names the section for screen readers. */}
        <h2 id="testimonials-heading" className="sr-only">
          Testimonials
        </h2>
        <GlassTextReveal
          text="From solo practices to national brands, we make dentistry look as good as it is."
          className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold leading-[1.05] tracking-tight max-w-4xl"
          dimColor="rgb(10 10 10 / 0.2)"
          litColor="rgb(10 10 10 / 0.9)"
          glintColor="rgb(226 226 226)"
          edgeColor="rgb(128 128 128)"
        />
        {/* The jtd mark above the small line, as in the Recent Work header (mirrored). */}
        <div className="flex flex-col items-start gap-4 sm:items-end">
          {/* The favicon's white jtd mark, inverted to black. Unoptimised: it's an SVG. */}
          <Image
            src="/favicon.svg"
            alt="jtd"
            width={48}
            height={48}
            unoptimized
            className="h-9 md:h-10 w-auto invert select-none"
            draggable={false}
          />
          <p className="text-base md:text-lg font-medium leading-snug text-gray-600 sm:text-right sm:max-w-[16rem] md:max-w-xs">
            Kind words from the dentists, teams and brands we&apos;ve worked with.
          </p>
        </div>
      </div>

      {/* Full width: the negative margins cancel the section's side padding, so the cards run to
          the edges of the screen. Vertical padding (not margin) so their shadows aren't clipped
          by overflow-hidden. */}
      <ParallaxViewport className="testimonial-viewport edge-fade overflow-hidden py-10 -mx-10 sm:-mx-[120px]" {...pause}>
        <ul
          ref={trackRef}
          className="testimonial-track"
          style={{ ["--testimonial-duration" as string]: `${n * SECONDS_PER_CARD}s` }}
        >
          {[...items, ...items].map((item, i) => {
            const copy = i >= n;
            return (
              <li key={copy ? `${item.id}-copy` : item.id} className="testimonial-slide" aria-hidden={copy || undefined}>
                <TestimonialCard item={item} copy={copy} />
              </li>
            );
          })}
        </ul>
      </ParallaxViewport>
    </section>
  );
}

// How far the background photos drift either way while the carousel crosses the screen, as a share
// of a card's height. .parallax-media zooms them in enough to cover it.
const PARALLAX = 5; // %

// The carousel's viewport, which also drives the photos' parallax: its scroll progress goes
// straight to --parallax-y, so scrolling doesn't re-render. Its own component so useScroll's
// target is always mounted (the section renders nothing until there are testimonials).
function ParallaxViewport({
  className,
  children,
  ...handlers
}: { className: string; children: React.ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    ref.current?.style.setProperty("--parallax-y", `${((v - 0.5) * 2 * PARALLAX).toFixed(2)}%`);
  });
  return (
    <div ref={ref} className={className} {...handlers}>
      {children}
    </div>
  );
}

// `copy`: one of the duplicate cards that let the carousel loop, hidden from assistive technology,
// so its link is taken out of the tab order too.
function TestimonialCard({ item, copy }: { item: Testimonial; copy: boolean }) {
  const position = item.imageFocus ? `${item.imageFocus.x * 100}% ${item.imageFocus.y * 100}%` : "50% 50%";
  // Placeholders until the background photo and the profile picture have loaded.
  const { loaded, markLoaded } = useLoaded();
  return (
    <figure
      className={`testimonial-card${item.imageUrl ? " img-skeleton img-skeleton-dark" : ""}`}
      data-loaded={loaded(item.imageUrl) || undefined}
    >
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
            className="object-cover select-none media-fade"
            style={{ objectPosition: position }}
            data-loaded={loaded(item.imageUrl) || undefined}
            onLoad={() => markLoaded(item.imageUrl!)}
            onError={() => markLoaded(item.imageUrl!)}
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
          <span
            className="img-skeleton img-skeleton-dark relative h-11 w-11 shrink-0 rounded-full"
            data-loaded={loaded(item.photoUrl) || undefined}
          >
            <Image
              src={sanityImageUrl(item.photoUrl, 160)}
              alt=""
              crossOrigin="anonymous"
              width={44}
              height={44}
              className="media-fade relative h-11 w-11 rounded-full object-cover"
              data-loaded={loaded(item.photoUrl) || undefined}
              onLoad={() => markLoaded(item.photoUrl!)}
              onError={() => markLoaded(item.photoUrl!)}
            />
          </span>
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
