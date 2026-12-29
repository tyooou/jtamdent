"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useMotionValueEvent, useScroll } from "framer-motion";
import { protectImage } from "../lib/dom";
import GlassTextReveal from "./GlassTextReveal";
import { useLoaded } from "../hooks/useLoaded";

type Service = {
  id: string;
  title: string;
  description: string | null;
  url: string;
  width: number;
  height: number;
  focus: { x: number; y: number } | null;
  caption: string | null;
};

/**
 * Services from Sanity (`service` documents) on a black block, in two columns: a vertical list of
 * cards on the left, one per service, and the photos filling the right column, each with its
 * optional caption (the photo's Caption in Sanity) on a frosted glass card. Hovering a card (tapping it on
 * a touch screen, or focusing it with the keyboard) opens it to show its description and
 * cross-fades the photo column to its photo. The last one shown stays open when the pointer
 * leaves. Renders nothing until there is at least one service.
 */
export default function ServicesSection() {
  const [items, setItems] = useState<Service[]>([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/services?limit=12")
      .then((res) => (res.ok ? res.json() : { docs: [] }))
      .then((data: { docs?: Service[] }) => {
        if (!cancelled) setItems(data.docs ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <section
      id="services"
      aria-labelledby="services-heading"
      data-nav-dark
      className="bg-black text-white scroll-mt-[60px] lg:scroll-mt-[68px]"
    >
      {/* Lined up with the Recent Work header on the left (120px in; 40px on phones). From md,
          two columns: the heading and cards on the left, and the photo filling the right column
          from the top of the block to the bottom and out to the right edge of the screen.
          Stacked on phones: heading, photo, cards. */}
      <div className="flex flex-col gap-4 py-8 px-10 sm:px-[120px] md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] md:grid-rows-[auto_1fr] md:gap-x-6 md:gap-y-0 md:py-0 md:pr-0 md:min-h-[560px] lg:gap-x-8">
        <div className="max-w-2xl md:col-start-1 md:row-start-1 md:pt-12 md:pb-6">
          {/* Not shown, but names the section for screen readers and the navbar's link. */}
          <h2 id="services-heading" className="sr-only">
            Services
          </h2>
          {/* The other sections' glint slogan, in its default colours for a dark background. */}
          <GlassTextReveal
            text="Everything your practice needs, on camera."
            className="text-3xl md:text-4xl lg:text-5xl font-bold leading-[1.05] tracking-tight mb-3"
          />
          <p className="text-sm sm:text-base text-white/60 leading-relaxed">
            Photography and video made for dental practices, brands and the people behind them.
          </p>
        </div>

        <ol className="services-list order-3 md:order-none md:col-start-1 md:row-start-2 md:pb-12">
          {items.map((item, i) => (
            <ServiceCard
              key={item.id}
              item={item}
              index={i}
              active={i === active}
              onShow={() => setActive(i)}
            />
          ))}
        </ol>

        <ServicesFrame items={items} active={active} />
      </div>
    </section>
  );
}

type CardProps = {
  item: Service;
  index: number;
  active: boolean;
  onShow: () => void;
};

// Mouse events rather than pointer events: a finger scrolling past fires pointerenter, which would
// open every card it crosses. A tap still fires mouseenter and click.
function ServiceCard({ item, index, active, onShow }: CardProps) {
  return (
    <li className={`service-card${active ? " is-active" : ""}`} onMouseEnter={onShow}>
      <button type="button" className="service-card-head" onClick={onShow} onFocus={onShow} aria-expanded={active}>
        <span className="w-6 shrink-0 tabular-nums text-sm text-white/40">{String(index + 1).padStart(2, "0")}</span>
        <h3 className="service-card-title">{item.title}</h3>
      </button>
      {item.description && (
        <div className="service-card-more">
          <p className="min-h-0 overflow-hidden text-sm leading-relaxed text-white/65">
            <span className="block pt-1.5">{item.description}</span>
          </p>
        </div>
      )}
    </li>
  );
}

// How far the photos drift either way while the frame crosses the screen, as a share of its
// height. .parallax-media zooms them in enough to cover it.
const PARALLAX = 5; // %

// The photo column. Its own component so useScroll's target is always mounted (it throws on a
// ref that isn't attached, and the section renders nothing until there are services).
function ServicesFrame({ items, active }: { items: Service[]; active: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const { loaded, markLoaded } = useLoaded();
  // Parallax, written straight to a CSS variable so scrolling doesn't re-render.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    ref.current?.style.setProperty("--parallax-y", `${((v - 0.5) * 2 * PARALLAX).toFixed(2)}%`);
  });

  return (
    <div ref={ref} className="services-frame order-2 md:order-none md:col-start-2 md:row-start-1 md:row-span-2">
      {items.map((item, i) => (
        // Only the current photo's caption is read out; the photos themselves are decorative.
        // A dark placeholder until the photo has loaded.
        <div
          key={item.id}
          className={`service-photo img-skeleton img-skeleton-dark${i === active ? " is-active" : ""}`}
          aria-hidden={i !== active || undefined}
          data-loaded={loaded(item.url) || undefined}
        >
          {/* The drift moves this layer; the photo inside keeps its own settle-in zoom. */}
          <div className="parallax-media absolute inset-0">
            <ServicePhoto item={item} loaded={loaded(item.url)} onLoaded={() => markLoaded(item.url)} />
          </div>
          {item.caption && <p className="service-caption">{item.caption}</p>}
        </div>
      ))}
    </div>
  );
}

function ServicePhoto({ item, loaded, onLoaded }: { item: Service; loaded: boolean; onLoaded: () => void }) {
  const position = item.focus ? `${item.focus.x * 100}% ${item.focus.y * 100}%` : "50% 50%";
  return (
    // No alt text: the photos only illustrate the cards beside them.
    <Image
      src={item.url}
      alt=""
      crossOrigin="anonymous"
      fill
      sizes="(min-width: 768px) 60vw, 100vw"
      className="object-cover select-none media-fade"
      style={{ objectPosition: position }}
      data-loaded={loaded || undefined}
      onLoad={onLoaded}
      onError={onLoaded}
      {...protectImage}
    />
  );
}
