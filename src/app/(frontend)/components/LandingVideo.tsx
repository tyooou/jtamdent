import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import Slogan from "./Slogan";
import LandingMetrics from "./LandingMetrics";
import { getSmoothScroll } from "../lib/smoothScroll";

/**
 * The landing video's grade, applied by the overlays below: a clinical look, most of the colour
 * taken out (a grey layer in the `saturation` blend mode, at `desaturate` strength), then a cool
 * slate tint that also darkens it for the white headline.
 */
const HERO_GRADE = {
  desaturate: 0.2,
  tint: "rgb(15, 23, 42)", // Tailwind slate-900
  tintOpacity: 0.4,
};

// Parallax, as three depths: the page scrolls at full speed, the slogan at 80% (it drifts down
// 0.2px per pixel scrolled) and the video at 60% (0.4px), so the video lags furthest behind.
// The container clips the overhang. Capped at two viewports of scroll, after which the hero is
// long out of view.
const PARALLAX = 0.4;
const SLOGAN_PARALLAX = 0.2;
const PARALLAX_MAX_SCROLL = 2000;

type LandingVideoProps = {
  isActive?: boolean;
};

// Scrolls down one screen, through Lenis when it's running so the motion matches the wheel.
function scrollOn() {
  const lenis = getSmoothScroll();
  if (lenis) lenis.scrollTo(window.innerHeight, { duration: 1.2 });
  else window.scrollTo({ top: window.innerHeight, behavior: "smooth" });
}

export default function LandingVideo({ isActive = true }: LandingVideoProps) {
  const [showScroll, setShowScroll] = useState(true);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(() => typeof window !== "undefined" && window.innerWidth < 768);
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [showLoadingOverlay, setShowLoadingOverlay] = useState(true);
  // The layout mounts this on every route. Don't fetch or download the video (several MB)
  // until the home page has actually been shown; after that, keep it so it resumes instantly.
  const [hasBeenActive, setHasBeenActive] = useState(isActive);
  if (isActive && !hasBeenActive) setHasBeenActive(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  // A motion value, so scrolling updates the transform directly without re-rendering.
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const parallax = (rate: number) => (y: number) =>
    reduceMotion ? 0 : Math.min(Math.max(y, 0), PARALLAX_MAX_SCROLL) * rate;
  const videoY = useTransform(scrollY, parallax(PARALLAX));
  const sloganY = useTransform(scrollY, parallax(SLOGAN_PARALLAX));

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useEffect(() => {
    if (!hasBeenActive) return;

    const type = isMobile ? "mobile" : "desktop";
    // Bump the version to force every visitor onto the current video immediately.
    const cacheKey = `landing-video-url-v3-${type}`;

    (async () => {
      setIsVideoReady(false);
      // Start the cached video straight away, but always check for a newer one in the background
      // so a re-uploaded video reaches returning visitors on their next visit.
      const cachedUrl = localStorage.getItem(cacheKey);
      if (cachedUrl) setVideoUrl(cachedUrl);

      try {
        const res = await fetch(`/api/landing-videos?type=${type}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const fileUrl: string | null = data.docs?.[0]?.url || null;

        if (fileUrl) {
          localStorage.setItem(cacheKey, fileUrl);
          if (!cachedUrl) setVideoUrl(fileUrl);
        } else {
          localStorage.removeItem(cacheKey);
          if (!cachedUrl) {
            setVideoUrl(null);
            setIsVideoReady(true);
          }
        }
      } catch (err) {
        console.error("Error fetching landing video:", err);
        if (!cachedUrl) {
          setVideoUrl(null);
          setIsVideoReady(true);
        }
      }
    })();
  }, [isMobile, hasBeenActive]);

  useEffect(() => {
    const handleScroll = () => setShowScroll(window.scrollY < 200);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lock page scrolling behind the loading splash, but only while the home page is showing.
  useEffect(() => {
    if (!isActive) {
      document.body.style.overflow = "";
      return;
    }
    if (!isVideoReady) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
    document.body.style.overflow = "";
  }, [isActive, isVideoReady]);

  useEffect(() => {
    if (!isVideoReady) {
      // Re-show the splash when a different video (desktop ↔ mobile) starts loading. Runs only
      // when readiness flips, so it can't cascade.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShowLoadingOverlay(true);
      return;
    }

    const timeout = window.setTimeout(() => {
      setShowLoadingOverlay(false);
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [isVideoReady]);

  useEffect(() => {
    if (isActive && showLoadingOverlay) {
      document.body.classList.add("landing-loading");
      return () => document.body.classList.remove("landing-loading");
    }
    document.body.classList.remove("landing-loading");
  }, [isActive, showLoadingOverlay]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (!isActive) {
      video.pause();
      return;
    }

    if (isVideoReady) {
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => undefined);
      }
    }
  }, [isActive, isVideoReady, videoUrl]);

  return (
    // data-landing-hero: the navbar keeps its logo white while it is over this.
    <div data-landing-hero className="relative w-full min-h-screen overflow-hidden">
      {videoUrl && (
        <motion.video
          key={videoUrl}
          style={{ y: videoY }}
          crossOrigin="anonymous"
          data-landing-video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover absolute inset-0"
          preload="auto"
          onCanPlay={() => setIsVideoReady(true)}
          onLoadedData={() => setIsVideoReady(true)}
          ref={videoRef}
        >
          <source src={videoUrl} type="video/mp4" />
          Your browser does not support the video tag.
        </motion.video>
      )}
      {showLoadingOverlay && isActive && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center bg-black transition-opacity duration-300 ${
            isVideoReady ? "opacity-0" : "opacity-100"
          }`}
        >
          <div className="flex flex-col items-center gap-5">
            <p className="loading-title text-white text-4xl sm:text-6xl font-bold">
              jtamdent
            </p>
          </div>
        </div>
      )}
      {/* The grade (HERO_GRADE): desaturate, then a cool slate tint. */}
      <div
        className="absolute inset-0 pointer-events-none mix-blend-saturation"
        style={{ backgroundColor: "#808080", opacity: HERO_GRADE.desaturate }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ backgroundColor: HERO_GRADE.tint, opacity: HERO_GRADE.tintOpacity }}
      />
      {/* Bottom-left, inset by the same 16px / 48px as the navbar's logo from the page edge. */}
      {/* pr-10 on mobile keeps the headline clear of the scroll chevron in the bottom-right. */}
      <motion.div
        style={{ y: sloganY }}
        className="absolute left-4 right-4 bottom-4 md:left-12 md:right-12 md:bottom-12 text-white pr-10 md:pr-0"
      >
        <div className="max-w-4xl">
          <Slogan play={isActive && isVideoReady && !showLoadingOverlay} />
        </div>
      </motion.div>
      {/* The metrics, stacked over the right of the video (vertically centred, clear of the
          headline), drifting with the same parallax as the headline. They play once the splash
          has gone. */}
      <div className="absolute right-12 top-1/2 -translate-y-1/2 z-10 hidden lg:block">
        <motion.div style={{ y: sloganY }}>
          <LandingMetrics play={isActive && isVideoReady && !showLoadingOverlay} />
        </motion.div>
      </div>
      {/* "Scroll" on a frosted glass card, bottom-right at the headline's inset (just
          the arrow on phones, where the headline needs the width). Pressing it scrolls down a
          screen. Fades out once the visitor has scrolled. */}
      {isActive && (
        <button
          type="button"
          onClick={scrollOn}
          tabIndex={showScroll ? undefined : -1}
          aria-hidden={!showScroll || undefined}
          className={`scroll-cue absolute bottom-4 right-4 md:bottom-12 md:right-12 z-20 transition-opacity duration-500 ${showScroll ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        >
          <span className="sr-only md:not-sr-only">Scroll</span>
          {/* A plain down arrow (shaft and head). */}
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m0 0-6-6m6 6 6-6" />
          </svg>
        </button>
      )}
      <style jsx>{`
        .loading-title {
          animation: loadingPulse 1.4s ease-in-out infinite;
        }

        @keyframes loadingPulse {
          0% {
            opacity: 0.35;
            transform: scale(0.98);
          }
          50% {
            opacity: 1;
            transform: scale(1.02);
          }
          100% {
            opacity: 0.35;
            transform: scale(0.98);
          }
        }
      `}</style>
    </div>
  );
}
