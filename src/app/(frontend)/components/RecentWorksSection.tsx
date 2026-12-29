"use client";

import { motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { useState, useRef, useEffect, type KeyboardEvent } from "react";
import Image from "next/image";
import NavigationLink from "./NavigationLink";
import GlassImage, { GlassSurface } from "./GlassImage";
import GlassTextReveal from "./GlassTextReveal";
import { protectImage } from "../lib/dom";
import { useLoaded } from "../hooks/useLoaded";

// Cards are 1053:544 and 90% of the screen's height, made shorter only where that would leave
// less than SIDE either side of the current card for its neighbours. Phones get tall cards at 90%
// of the screen's height instead: at that ratio they would be under 200px tall. `svh` (the height
// with the browser's bars showing) so phones don't resize the cards as their address bar hides
// and shows while scrolling.
const CARD_HEIGHT_SHARE = 0.9;
const CARD_RATIO = 1053 / 544;
const PHONE_CARD_HEIGHT = "90svh";
const SIDE = { phone: 40, wide: 120 }; // px either side of the current card
const GAP = 24; // px between cards
const PARALLAX = 5; // % of a card's height either way; .parallax-media zooms in enough to cover it
// Clips the moving media to the card's corners (radius below). The card's own overflow clip
// isn't enough: a moving video is drawn on its own layer, which escapes rounded clipping.
const MEDIA_CLIP = "[clip-path:inset(0_round_16px)] sm:[clip-path:inset(0_round_24px)]";
// The slide between cards: eases out without overshooting.
const SLIDE = { type: "tween", duration: 0.6, ease: [0.32, 0.72, 0, 1] } as const;

interface Project {
  title: string;
  description: string;
  url: string;
  mimeType?: string;
  filename?: string;
}

/**
 * The home page's Recent Work carousel: a full-width strip of same-size cards with the current one
 * in the middle and its neighbours either side, dimmed. It loops: the track holds a copy of every
 * card before and after the real ones, and once a slide lands on a copy it jumps, without
 * animating, to the identical real card. It starts on the middle work. Clicking a dimmed card
 * either side slides to it (the current card does nothing), as does focusing and pressing it,
 * and swiping on phones.
 */
export default function RecentWorksSection() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  // Parallax: while the strip crosses the screen, the photos inside the cards drift from PARALLAX
  // above centre to PARALLAX below it (.parallax-media). Written straight to a CSS variable, so
  // scrolling doesn't re-render.
  const { scrollYProgress: crossing } = useScroll({ target: containerRef, offset: ["start end", "end start"] });
  useMotionValueEvent(crossing, "change", (v) => {
    containerRef.current?.style.setProperty("--parallax-y", `${((v - 0.5) * 2 * PARALLAX).toFixed(2)}%`);
  });
  const [containerWidth, setContainerWidth] = useState(0);
  const [projects, setProjects] = useState<Project[]>([]);
  // Index into the track. With copies, the real cards are n..2n-1.
  const [pos, setPos] = useState(0);
  // True while making a loop jump, which must not animate.
  const [jumping, setJumping] = useState(false);
  // Whether the carousel is on screen: only then does the current card's video play.
  const [inView, setInView] = useState(false);
  const reduceMotion = useReducedMotion();
  // Where each work's video was paused, by work index, so its copies carry on from the same frame
  // (a loop jump swaps which copy is current) and coming back to it resumes it.
  const [resumeTimes] = useState(() => new Map<number, number>());
  // Each card shows a placeholder until its photo or video has loaded.
  const { loaded, markLoaded } = useLoaded();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.25 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const res = await fetch("/api/recent-works?limit=10");
        const data: { docs?: Project[] } = await res.json();
        const docs = data.docs ?? [];
        setProjects(docs);
        const middle = Math.floor((docs.length - 1) / 2);
        setJumping(true);
        setPos(docs.length > 1 ? docs.length + middle : 0);
      } catch (err) {
        setProjects([]);
        console.error("Error fetching recent works:", err);
      }
    };
    fetchProjects();
  }, []);

  const [cardWidth, setCardWidth] = useState(1200);
  const [cardHeight, setCardHeight] = useState<number | string>(620);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const updateDimensions = () => {
      const mobile = window.innerWidth < 640;
      const container = containerRef.current?.offsetWidth ?? window.innerWidth;
      const available = container - 2 * (mobile ? SIDE.phone : SIDE.wide);
      if (mobile) {
        setCardWidth(available);
        setCardHeight(PHONE_CARD_HEIGHT);
      } else {
        const height = Math.min(window.innerHeight * CARD_HEIGHT_SHARE, available / CARD_RATIO);
        setCardWidth(Math.round(height * CARD_RATIO));
        setCardHeight(Math.round(height));
      }
      setIsMobile(mobile);
      setContainerWidth(container);
    };
    updateDimensions();
    window.addEventListener("resize", updateDimensions);
    return () => window.removeEventListener("resize", updateDimensions);
  }, []);

  // After a jump has been painted, turn the slide back on (two frames, so the browser has
  // applied the jump first).
  useEffect(() => {
    if (!jumping) return;
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setJumping(false));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [jumping]);

  const n = projects.length;
  const loops = n > 1;
  const track = loops ? [...projects, ...projects, ...projects] : projects;
  const active = n ? ((pos % n) + n) % n : 0;
  const step = cardWidth + GAP;
  const radius = isMobile ? 16 : 24; // px, the cards' corners and their glass highlights
  const x = containerWidth / 2 - cardWidth / 2 - pos * step;

  const move = (by: number) => {
    if (!loops) return;
    setPos((p) => Math.min(Math.max(p + by, 0), track.length - 1));
  };

  const onSlideEnd = () => {
    // Landed on a copy: jump to the same card in the real set.
    if (loops && !jumping && (pos < n || pos >= 2 * n)) {
      setJumping(true);
      setPos(n + active);
    }
  };

  return (
    // -mx-10 cancels the page Section's padding, so the strip runs to the edges of the screen.
    // Tight to its neighbours: no padding of its own at the top (the page Section's 40px is
    // enough under the landing video), and -mb-8 takes back most of the Section's 40px below, so
    // the company logos follow closely.
    <div className="-mx-10 -mb-8 flex flex-col overflow-hidden">
      {/* Lined up with the current card's edges: a small slogan and the jtd mark on the left, the
          heading and main slogan on the right. Stacked on phones. */}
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
          {/* The navbar's dark "Talk to Us" button style, as it looks in the compact bar
              (.nav-pills-light). */}
          <div className="nav-pills-light flex flex-wrap justify-end gap-2 mt-5 md:mt-6">
            <NavigationLink text="Photography" href="/photography" className="nav-pill nav-pill-primary" newPage />
            <NavigationLink text="Videography" href="/videography" className="nav-pill nav-pill-primary" newPage />
          </div>
        </div>
      </div>

      <div ref={containerRef} className="edge-fade relative w-full overflow-hidden pt-6 md:pt-8 pb-4">
        <motion.div
          className="flex select-none"
          style={{ gap: GAP }}
          animate={{ x }}
          onAnimationComplete={onSlideEnd}
          transition={jumping ? { duration: 0 } : SLIDE}
          drag={isMobile && loops ? "x" : false}
          dragConstraints={{ left: x - step, right: x + step }}
          dragElastic={0.15}
          onDragEnd={(e, info) => {
            if (info.offset.x < -50) move(1);
            else if (info.offset.x > 50) move(-1);
          }}
        >
          {track.map((project, i) => {
            const isCurrent = i === pos;
            const copy = loops && (i < n || i >= 2 * n);
            // The cards either side of the current one, which can be tabbed to and pressed.
            const neighbour = loops && Math.abs(i - pos) === 1;
            return (
              // Every card is the same size; the ones either side of the current card are dimmed,
              // brighten on hover and slide to the middle when clicked (or, with the keyboard,
              // focused and pressed). Swiping moves it on phones.
              <div
                key={i}
                className={`flex-shrink-0 relative img-skeleton shadow-lg overflow-hidden ${
                  jumping ? "" : "transition-opacity duration-300"
                } ${isCurrent ? "opacity-100" : "opacity-60 hover:opacity-90 focus-visible:opacity-90 cursor-pointer"}`}
                onClick={isCurrent ? undefined : () => setPos(i)}
                {...(neighbour && {
                  role: "button",
                  tabIndex: 0,
                  "aria-label": `Show ${project.title}`,
                  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
                    if (event.key !== "Enter" && event.key !== " ") return;
                    event.preventDefault();
                    setPos(i);
                  },
                })}
                style={{ width: cardWidth, height: cardHeight, borderRadius: radius }}
                data-loaded={loaded(project.url) || undefined}
                // A copy is hidden from screen readers unless it's next to the current card.
                aria-hidden={(copy && !isCurrent && !neighbour) || undefined}
              >
                {/* Lit like glass along its edges (GlassImage). Its highlights sit above the
                    caption below, which lets the pointer through to it. */}
                {project.url && (
                  project.mimeType?.startsWith("video") ? (
                    <GlassSurface className={`absolute inset-0 ${MEDIA_CLIP}`} radius={radius}>
                      <CardVideo
                        src={project.url}
                        playing={isCurrent && inView && !reduceMotion}
                        resumeKey={i % Math.max(n, 1)}
                        resumeTimes={resumeTimes}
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
                      sizes="(max-width: 768px) 100vw, 90vw"
                      priority={i === pos}
                      {...protectImage}
                    />
                  )
                )}
                {/* The title and description on a frosted glass card in the top left (.work-caption). */}
                <div className="work-caption">
                  <h3 className="text-base sm:text-lg md:text-xl font-bold mb-1 text-white">{project.title}</h3>
                  <p className="text-xs sm:text-sm text-white/85 leading-snug">{project.description}</p>
                </div>
              </div>
            );
          })}
        </motion.div>
      </div>

      {/* Mobile swipe indicator */}
      <div className="flex justify-center mt-4 md:hidden">
        <p className="text-xs text-gray-500">← Swipe to navigate →</p>
      </div>
    </div>
  );
}

type CardVideoProps = {
  src: string;
  playing: boolean;
  resumeKey: number;
  resumeTimes: Map<number, number>;
  loaded: boolean;
  onLoaded: () => void;
};

// A card's video: muted and looping, playing only while `playing` (the current card, on screen,
// without reduced motion). Others just load their first frame.
function CardVideo({ src, playing, resumeKey, resumeTimes, loaded, onLoaded }: CardVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video || !playing) return;
    const resumeAt = resumeTimes.get(resumeKey);
    if (resumeAt !== undefined && Math.abs(video.currentTime - resumeAt) > 0.25) video.currentTime = resumeAt;
    // Rejected if the browser blocks autoplay (e.g. Low Power Mode); the first frame stays.
    video.play().catch(() => {});
    return () => {
      resumeTimes.set(resumeKey, video.currentTime);
      video.pause();
    };
  }, [playing, resumeKey, resumeTimes]);

  return (
    // Rounded itself too: a playing video is drawn on its own layer, which the card's overflow
    // clip doesn't round while the track is moving.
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
      muted
      loop
      playsInline
      preload={playing ? "auto" : "metadata"}
      tabIndex={-1}
      style={{ pointerEvents: "none" }}
    />
  );
}
