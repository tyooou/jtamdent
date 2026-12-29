"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionValueEvent, useScroll } from "framer-motion";
import Image from "next/image";
import ContactForm from "./ContactForm";
import RippleHeading from "./RippleHeading";
import { useLoaded } from "../hooks/useLoaded";
import { protectImage } from "../lib/dom";

type Photo = { url: string; focus: { x: number; y: number } | null };

/**
 * The contact section (id="contact": the navbar's "Talk to Us" scrolls here). A large slogan whose
 * key words bounce in a ripple (RippleHeading) as it scrolls into view, with a small line beside
 * it. Below, the form on the left (two thirds) and a photo on the right (the Contact
 * singleton's photo in Sanity, or the newest from Photos), from md; on phones just the form. As
 * wide as the other sections' content (120px in from each side; 40px on phones).
 */
export default function ContactSection() {
  const [photo, setPhoto] = useState<Photo | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/contact-photo")
      .then((res) => (res.ok ? res.json() : { photo: null }))
      .then((data: { photo?: Photo | null }) => {
        if (!cancelled) setPhoto(data.photo ?? null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section
      id="contact"
      aria-label="Contact"
      className="px-10 sm:px-[120px] py-10 md:py-16 scroll-mt-16 md:scroll-mt-28"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-10 mb-8 md:mb-10">
        {/* "Interested?", "chat" and "coffee." bounce in a ripple, letter by letter. */}
        <RippleHeading
          text="Interested? Let's chat over coffee."
          bounce={["Interested?", "chat", "coffee."]}
          className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold leading-[1.05] tracking-tight max-w-4xl text-zinc-900"
        />
        <p className="text-base md:text-lg font-medium leading-snug text-gray-600 sm:text-right sm:max-w-[16rem] md:max-w-xs">
          Have a project or idea in mind? We&apos;d love to chat and see how we can help bring your vision to life.
        </p>
      </div>
      {/* Two columns once there's a photo, the form taking two thirds; until then the form takes
          the full width. */}
      <div className={`grid gap-8 md:gap-10 lg:gap-14 ${photo ? "md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" : ""}`}>
        <ContactForm />
        {/* Decorative, so no alt text. Hidden on phones, where it would push the form down. */}
        {photo && <ContactPhoto photo={photo} />}
      </div>
    </section>
  );
}

// How far the photo drifts either way while it crosses the screen, as a share of its height.
// .parallax-media zooms it in enough to cover it.
const PARALLAX = 5; // %

// The photo, with the other sections' scroll parallax. Its own component so useScroll's target is
// always mounted (the photo arrives after the first render).
function ContactPhoto({ photo }: { photo: Photo }) {
  const ref = useRef<HTMLDivElement>(null);
  const { loaded, markLoaded } = useLoaded();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    ref.current?.style.setProperty("--parallax-y", `${((v - 0.5) * 2 * PARALLAX).toFixed(2)}%`);
  });
  const position = photo.focus ? `${photo.focus.x * 100}% ${photo.focus.y * 100}%` : "50% 50%";

  return (
    <div
      ref={ref}
      className="img-skeleton relative hidden md:block min-h-[420px] overflow-hidden rounded-2xl"
      data-loaded={loaded(photo.url) || undefined}
      aria-hidden="true"
    >
      <div className="parallax-media absolute inset-0">
        <Image
          src={photo.url}
          alt=""
          fill
          sizes="(min-width: 1440px) 400px, 30vw"
          className="media-fade object-cover select-none"
          style={{ objectPosition: position }}
          data-loaded={loaded(photo.url) || undefined}
          onLoad={() => markLoaded(photo.url)}
          onError={() => markLoaded(photo.url)}
          {...protectImage}
        />
      </div>
    </div>
  );
}
