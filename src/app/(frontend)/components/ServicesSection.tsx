"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { protectImage } from "../lib/dom";

type Service = {
  id: string;
  title: string;
  description: string | null;
  url: string;
  width: number;
  height: number;
  focus: { x: number; y: number } | null;
};

/**
 * Services from Sanity (`service` documents) on a black block, in two columns: a vertical list of
 * cards on the left, one per service, and the photos on the right. Hovering a card (tapping it on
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
      <div className="max-w-6xl mx-auto px-4 md:px-10 py-8 md:py-12">
        <div className="mb-4 md:mb-6 max-w-2xl">
          <h2 id="services-heading" className="text-3xl md:text-4xl font-bold mb-2">
            Services
          </h2>
          <p className="text-sm sm:text-base text-white/60 leading-relaxed">
            Photography and video made for dental practices, brands and the people behind them.
          </p>
        </div>

        <div className="flex flex-col gap-3 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] md:items-start md:gap-6 lg:gap-8">
          <ol className="services-list order-2 md:order-1">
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

          <div className="services-frame order-1 md:order-2" aria-hidden="true">
            {items.map((item, i) => (
              <div key={item.id} className={`service-photo${i === active ? " is-active" : ""}`}>
                <ServicePhoto item={item} />
              </div>
            ))}
          </div>
        </div>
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

function ServicePhoto({ item }: { item: Service }) {
  const position = item.focus ? `${item.focus.x * 100}% ${item.focus.y * 100}%` : "50% 50%";
  return (
    // No alt text: the photos only illustrate the cards beside them.
    // crossOrigin: an SVG upload skips Next's optimiser and loads straight from Sanity, and
    // without it would taint the navbar glass's canvas (see CLAUDE.md).
    <Image
      src={item.url}
      alt=""
      crossOrigin="anonymous"
      fill
      sizes="(min-width: 1152px) 680px, (min-width: 768px) 62vw, 100vw"
      className="object-cover select-none"
      style={{ objectPosition: position }}
      {...protectImage}
    />
  );
}
