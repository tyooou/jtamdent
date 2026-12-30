"use client";

import { useInView, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { useState, useRef, useEffect, type CSSProperties } from "react";
import Image from "next/image";
import NavigationLink from "./NavigationLink";
import GlassImage, { GlassSurface } from "./GlassImage";
import GlassTextReveal from "./GlassTextReveal";
import { protectImage } from "../lib/dom";
import { useLoaded } from "../hooks/useLoaded";
import { useEasedPause } from "../hooks/useEasedPause";

// The strip drifts left SECONDS_PER_CARD per card: about the testimonials' speed in pixels, for
// these wider cards. Card size and spacing are in CSS (.work-*).
const SECONDS_PER_CARD = 36;
const PER_CARD_MS = SECONDS_PER_CARD * 1000;
// How long the arrows and dots take to slide the strip to a work.
const SLIDE_MS = 700;
// A set shorter than this is repeated, so the strip is always wider than the screen.
const MIN_SET = 4;
// The stack's tilt, top card first; the cards under these lie straight beneath.
const STACK_TILT = [0, -3, 2.5, -1.5]; // deg
const PARALLAX = 5; // % of a card's height either way; .parallax-media zooms in enough to cover it
const RADIUS = { phone: 16, wide: 24 }; // px, the cards' corners and their glass highlights
// Clips the moving media to the card's corners. The card's own overflow clip isn't enough: a
// moving video is drawn on its own layer, which escapes rounded clipping.
const MEDIA_CLIP = "[clip-path:inset(0_round_16px)] sm:[clip-path:inset(0_round_24px)]";

interface Project {
  title: string;
  description: string;
  url: string;
  mimeType?: string;
  filename?: string;
}

/**
 * The home page's Recent Work: same-size 16:9 cards drifting slowly left in an endless strip, like
 * the testimonials. They start stacked in a pile in the middle and fan out into the strip when it
 * scrolls into view. Pointing at the strip slows it to a stop. Arrows and a dot per work below it
 * slide it to the previous, next or chosen work, and the drift carries on from there. Each work is
 * an image or a video (Sanity's `media` file field); videos play muted and looping, without
 * controls, while the strip is on screen.
 */
export default function RecentWorksSection() {
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/recent-works?limit=10")
      .then((res) => res.json())
      .then((data: { docs?: Project[] }) => {
        if (!cancelled) setProjects(data.docs ?? []);
      })
      .catch((err) => {
        console.error("Error fetching recent works:", err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    // -mx-10 cancels the page Section's padding, so the strip runs to the edges of the screen.
    // Tight to its neighbours: no padding of its own at the top (the page Section's 40px is
    // enough under the landing video), and -mb-8 takes back most of the Section's 40px below, so
    // the company logos follow closely.
    <div className="-mx-10 -mb-8 flex flex-col overflow-hidden">
      {/* A small slogan and the jtd mark on the left, the heading and main slogan on the right.
          Stacked on phones. */}
      <div className="flex flex-col-reverse gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-10 px-10 sm:px-[120px] mb-6 md:mb-10">
        <div className="flex flex-col items-start gap-4 sm:max-w-[16rem] md:max-w-xs">
          <p className="text-base md:text-lg font-medium leading-snug text-gray-600">
            Photo and video for dental practices, brands and educators.
          </p>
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
        </div>
        <div className="flex flex-col items-end text-right">
          {/* Not shown, but still names the section for screen readers. */}
          <h2 className="sr-only">Recent Work</h2>
          {/* Lit by a glint as it scrolls into view; colours for the white page. */}
          <GlassTextReveal
            text="Dentistry, captured the way your patients see it."
            className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold leading-[1.05] tracking-tight max-w-4xl"
            dimColor="rgb(10 10 10 / 0.2)"
            litColor="rgb(10 10 10 / 0.9)"
            glintColor="rgb(226 226 226)"
            edgeColor="rgb(128 128 128)"
          />
          {/* The navbar's dark "Talk to Us" button style (.nav-pills-light). */}
          <div className="nav-pills-light flex flex-wrap justify-end gap-2 mt-5 md:mt-6">
            <NavigationLink text="Photography" href="/photography" className="nav-pill nav-pill-primary" newPage />
            <NavigationLink text="Videography" href="/videography" className="nav-pill nav-pill-primary" newPage />
          </div>
        </div>
      </div>

      {projects.length > 0 && <WorkStrip projects={projects} />}
    </div>
  );
}

// The strip itself. Its own component, mounted once there are works, so the scroll and in-view
// observers have their element from the start and the cards render stacked before they fan out.
function WorkStrip({ projects }: { projects: Project[] }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const pause = useEasedPause(trackRef);
  const reduceMotion = useReducedMotion();
  // Fans out once, when most of the strip has scrolled into view.
  const arrived = useInView(viewportRef, { once: true, amount: 0.5 });
  // Videos play only while some of the strip is on screen.
  const onScreen = useInView(viewportRef, { amount: 0.1 });
  const { loaded, markLoaded } = useLoaded();
  const [isPhone, setIsPhone] = useState(false);

  useEffect(() => {
    const update = () => setIsPhone(window.innerWidth < 640);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Parallax: while the strip crosses the screen, the media inside the cards drift from PARALLAX
  // above centre to PARALLAX below it (.parallax-media). Written straight to a CSS variable, so
  // scrolling doesn't re-render.
  const { scrollYProgress } = useScroll({ target: viewportRef, offset: ["start end", "end start"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    viewportRef.current?.style.setProperty("--parallax-y", `${((v - 0.5) * 2 * PARALLAX).toFixed(2)}%`);
  });

  const n = projects.length;
  // One set: the works, repeated whole until there are at least MIN_SET cards. The track holds
  // the set twice and moves by exactly one set (.work-track's animation), so it loops seamlessly.
  const setLength = Math.ceil(MIN_SET / n) * n;
  const track = Array.from({ length: setLength * 2 }, (_, i) => projects[i % n]);
  const radius = isPhone ? RADIUS.phone : RADIUS.wide;

  // The dot of the work at the strip's left edge.
  const [active, setActive] = useState(0);
  const tween = useRef(0);
  // Whether the drift was running before an arrow or dot paused it to slide.
  const resumeAfter = useRef<boolean | null>(null);
  // The card a slide is heading for, so a second click goes on from there.
  const heading = useRef<number | null>(null);
  useEffect(() => () => cancelAnimationFrame(tween.current), []);

  // The drift, or none with reduced motion (the strip is then scrolled sideways by hand).
  const drift = () => trackRef.current?.getAnimations?.()[0];
  const cardStep = () => {
    const card = trackRef.current?.firstElementChild as HTMLElement | null;
    return card ? card.offsetWidth + parseFloat(getComputedStyle(card).marginRight) : 0;
  };
  // How far along the strip is, in cards (the card at its left edge, with a fraction).
  const position = () => {
    const animation = drift();
    if (animation) return Number(animation.currentTime ?? 0) / PER_CARD_MS;
    const step = cardStep();
    return step ? (viewportRef.current?.scrollLeft ?? 0) / step : 0;
  };

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActive(((Math.round(position()) % n) + n) % n);
    }, 200);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- position() reads refs only; n is the only input
  }, [n]);

  // Slides the strip so card `target` is at its left edge, then lets the drift carry on.
  const goTo = (target: number) => {
    const animation = drift();
    if (!animation) {
      viewportRef.current?.scrollTo?.({ left: Math.max(target, 0) * cardStep(), behavior: "smooth" });
      return;
    }
    cancelAnimationFrame(tween.current);
    if (resumeAfter.current === null) resumeAfter.current = animation.playState === "running";
    animation.pause();
    const period = setLength * PER_CARD_MS;
    let from = Number(animation.currentTime ?? 0);
    let to = target * PER_CARD_MS;
    // Going back past the start: the same picture one whole set later.
    if (to < 0) {
      from += period;
      to += period;
    }
    heading.current = to / PER_CARD_MS;
    let start = -1; // the first frame's time
    const step = (now: number) => {
      if (start < 0) start = now;
      const t = Math.min((now - start) / SLIDE_MS, 1);
      animation.currentTime = from + (to - from) * (1 - (1 - t) ** 3);
      if (t < 1) {
        tween.current = requestAnimationFrame(step);
        return;
      }
      if (resumeAfter.current) animation.play();
      resumeAfter.current = null;
      heading.current = null;
    };
    tween.current = requestAnimationFrame(step);
  };
  const from = () => heading.current ?? position();
  const next = () => goTo(Math.floor(from() + 0.05) + 1);
  const previous = () => goTo(Math.ceil(from() - 0.05) - 1);
  // The nearest card of work `k`, ahead or behind.
  const show = (k: number) => {
    const base = Math.round(from());
    let delta = (((k - base) % n) + n) % n;
    if (delta > n / 2) delta -= n;
    goTo(base + delta);
  };

  return (
    <>
      <div
        ref={viewportRef}
        className="work-viewport edge-fade relative w-full overflow-hidden pt-6 md:pt-8 pb-10"
        {...pause}
      >
        <ul
          ref={trackRef}
          className="work-track"
          data-fanned={arrived || undefined}
          style={{ "--work-duration": `${setLength * SECONDS_PER_CARD}s` } as CSSProperties}
        >
          {track.map((project, i) => {
            // Only the first of each work is announced; the rest repeat it.
            const copy = i >= n;
            return (
              <li
                key={i}
                className="work-card img-skeleton shadow-lg overflow-hidden"
                style={
                  {
                    "--i": i,
                    "--stack-tilt": `${STACK_TILT[i] ?? 0}deg`,
                    borderRadius: radius,
                  } as CSSProperties
                }
                data-loaded={loaded(project.url) || undefined}
                aria-hidden={copy || undefined}
              >
                {/* Lit like glass along its edges (GlassImage). Its highlights sit above the
                    caption below, which lets the pointer through to it. */}
                {project.url &&
                  (project.mimeType?.startsWith("video") ? (
                    <GlassSurface className={`absolute inset-0 ${MEDIA_CLIP}`} radius={radius}>
                      <CardVideo
                        src={project.url}
                        allowed={onScreen && !reduceMotion}
                        loaded={loaded(project.url)}
                        onLoaded={() => markLoaded(project.url)}
                      />
                    </GlassSurface>
                  ) : (
                    <GlassImage
                      className={`absolute inset-0 ${MEDIA_CLIP}`}
                      radius={radius}
                      src={project.url}
                      alt={copy ? "" : project.title}
                      fill
                      imageClassName="parallax-media media-fade absolute inset-0 w-full h-full object-cover select-none rounded-[inherit]"
                      data-loaded={loaded(project.url) || undefined}
                      onLoad={() => markLoaded(project.url)}
                      onError={() => markLoaded(project.url)}
                      sizes="(max-width: 639px) 85vw, 78vh"
                      priority={i < 3}
                      {...protectImage}
                    />
                  ))}
                {/* The title and description on a frosted glass card in the top left (.work-caption). */}
                <div className="work-caption">
                  <h3 className="text-sm sm:text-base md:text-lg font-bold mb-0.5 text-white">{project.title}</h3>
                  <p className="text-xs sm:text-sm text-white/85 leading-snug">{project.description}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      {/* Shown once the cards have fanned out. */}
      <div className="work-controls" data-shown={arrived || undefined} inert={!arrived}>
        <button type="button" className="work-arrow" aria-label="Previous work" onClick={previous}>
          <Chevron direction="left" />
        </button>
        <div className="work-dots">
          {projects.map((project, k) => (
            <button
              key={k}
              type="button"
              className="work-dot"
              aria-label={`Show ${project.title}`}
              aria-current={k === active || undefined}
              onClick={() => show(k)}
            />
          ))}
        </div>
        <button type="button" className="work-arrow" aria-label="Next work" onClick={next}>
          <Chevron direction="right" />
        </button>
      </div>
    </>
  );
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={direction === "left" ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"} />
    </svg>
  );
}

type CardVideoProps = {
  src: string;
  /** The strip is on screen and motion is allowed. */
  allowed: boolean;
  loaded: boolean;
  onLoaded: () => void;
};

// A card's video: muted, looping and without controls. It plays while `allowed` and its own card
// is on screen (or nearly), so only the few visible cards decode at once, and is paused
// otherwise. Until it first plays it loads just its first frame.
function CardVideo({ src, allowed, loaded, onLoaded }: CardVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const visible = useInView(ref, { margin: "0px 200px" });
  const playing = allowed && visible;

  useEffect(() => {
    const video = ref.current;
    if (!video || !playing) return;
    // Rejected if the browser blocks autoplay (e.g. Low Power Mode); the first frame stays.
    video.play().catch(() => {});
    return () => video.pause();
  }, [playing]);

  return (
    <video
      ref={ref}
      src={src}
      crossOrigin="anonymous"
      className="parallax-media media-fade absolute inset-0 w-full h-full object-cover rounded-[inherit]"
      data-loaded={loaded || undefined}
      // Its first frame is showing: the card's placeholder can go.
      onLoadedData={onLoaded}
      onError={onLoaded}
      controls={false}
      disablePictureInPicture
      muted
      loop
      playsInline
      preload={playing ? "auto" : "metadata"}
      tabIndex={-1}
      style={{ pointerEvents: "none" }}
    />
  );
}
