"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import Logo from "./Logo";
import NavigationLink, { NewPageArrow } from "./NavigationLink";
import { scrollToSection } from "../lib/dom";
import { useLiquidGlass, type GlassCapture } from "../hooks/useLiquidGlass";
import { usePillGlass } from "../hooks/usePillGlass";
import { paintLandingVideo } from "../lib/landingMirror";

// The bar turns into glass past this scroll offset, and back below it.
const SCROLL_THRESHOLD = 40;
// Below this the buttons don't fit in the bar (about 910px with six), so it shows the menu button. Matches
// Tailwind's `lg`, which the classes below use.
const MOBILE_BREAKPOINT = 1024;

// Sizes for the two states, in px. The top-of-page heights are the ones the bar always had.
const TOP_HEIGHT = 112;
const TOP_HEIGHT_SHORT = 64; // mobile, or a viewport under 700px tall
const COMPACT_HEIGHT = 56;
const COMPACT_HEIGHT_MOBILE = 52;
const PULL_DOWN = 12;
const PULL_DOWN_MOBILE = 8;
const MOBILE_INSET = 12; // gap each side of the compact bar on mobile
// Compact desktop bar: left padding + logo + gap + links + right padding.
const COMPACT_PAD_LEFT = 22;
const COMPACT_GAP = 120; // space between the logo and the links
const COMPACT_PAD_RIGHT = 8;
const LOGO_TOP_SIZE = 30; // text-3xl
const LOGO_COMPACT_SIZE = 24; // text-2xl

// WebGL glass material: the library's defaults (refraction, chromatic aberration, Fresnel), a
// light blur, and a softer shadow. Brightness, saturation and specular boosts wash it out to white.
// cornerRadius matches the CSS layers' --nav-radius (half the height), so the bar is a capsule.
const glassConfig = (radius: number) => ({
  cornerRadius: 30,
  zRadius: radius,
  blurAmount: 0.9,
  refraction: 0.3,
  shadowOpacity: 0.16,
  shadowSpread: 14,
  shadowOffsetY: 4,
});

// The compact bar's glass can't see the landing video (it is outside the page), so while the bar
// is over the hero a hidden canvas behind it is repainted with the video every frame.
const paintBarMirror = (canvas: HTMLCanvasElement, capture?: GlassCapture) =>
  paintLandingVideo(canvas, canvas.getBoundingClientRect(), undefined, capture);
// Past this much scroll beyond one viewport the hero is out of sight.
const HERO_MARGIN = 100;

/**
 * What dark thing, if any, the logo's middle is over, so it should be white: the landing video
 * (LandingVideo's data-landing-hero) or a section marked data-nav-dark (the black Services block).
 */
function logoOverDark(logo: HTMLElement | null): "hero" | "section" | null {
  if (!logo) return null;
  const l = logo.getBoundingClientRect();
  const middle = l.top + l.height / 2;
  const hero = document.querySelector("[data-landing-hero]");
  // Off the home page the hero is display: none, so its bottom is 0.
  if (hero && hero.getBoundingClientRect().bottom > middle) return "hero";
  const overSection = [...document.querySelectorAll("[data-nav-dark]")].some((el) => {
    const r = el.getBoundingClientRect();
    return r.top <= middle && r.bottom > middle;
  });
  return overSection ? "section" : null;
}

// `primary` renders the item as a black pill (the call to action).
type NavItem = { primary?: boolean } & (
  { label: string; section: string } | { label: string; href: string }
);
const NAV_ITEMS: NavItem[] = [
  { label: "About", section: "about" },
  { label: "Testimonials", section: "testimonials" },
  { label: "Services", section: "services" },
  { label: "Photography", href: "/photography" },
  { label: "Videography", href: "/videography" },
  { label: "Talk to Us", section: "contact", primary: true },
];

export default function NavigationBar() {
  const pathname = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const isHome = pathname === "/" || pathname === "";

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isSmallHeight, setIsSmallHeight] = useState(false);
  const [compactWidth, setCompactWidth] = useState(0);
  const [nearHero, setNearHero] = useState(true);
  // The logo stays white over the landing video, also once the bar is compact.
  const [logoOnDark, setLogoOnDark] = useState<"hero" | "section" | null>("hero");

  const navRef = useRef<HTMLElement>(null);
  const logoRef = useRef<HTMLAnchorElement>(null);
  const mirrorRef = useRef<HTMLCanvasElement>(null);
  const barMirrorRef = useRef<HTMLCanvasElement>(null);

  // Pages without the landing video have nothing to sit transparently over.
  const compact = scrolled || !isHome;
  const radius = (isMobile ? COMPACT_HEIGHT_MOBILE : COMPACT_HEIGHT) / 2;
  const glass = useLiquidGlass(navRef, glassConfig(radius), {
    ref: barMirrorRef,
    active: isHome && compact && nearHero,
    paint: paintBarMirror,
  });
  // The buttons are liquid glass over the landing video, and solid once the bar is compact.
  const pillGlass = usePillGlass(navRef, mirrorRef, {
    enabled: isHome,
    atTop: !compact,
    layoutKey: isMobile ? "mobile" : "desktop",
  });

  const handleToClick = (section: string) => {
    setMobileMenuOpen(false);
    if (isHome) {
      scrollToSection(section);
      return;
    }
    router.push("/");
    // The home page renders after navigation; retry for a few frames until the section exists.
    let attempts = 0;
    const tryScroll = () => {
      const element = document.getElementById(section);
      if (element && element.offsetTop > 0) {
        scrollToSection(section);
      } else if (attempts < 20) {
        attempts++;
        requestAnimationFrame(tryScroll);
      }
    };
    setTimeout(tryScroll, 350);
  };

  // Measure the compact desktop width from the content, so the bar hugs its items.
  const measure = useCallback(() => {
    const logo = logoRef.current;
    const pills = navRef.current?.querySelectorAll<HTMLElement>(
      ":scope > .nav-pill:not(.nav-burger)",
    );
    if (!logo || !pills?.length || pills[0].offsetWidth === 0) return;
    // From the first button's left edge to the last one's right edge (offsets ignore transforms).
    const first = pills[0];
    const last = pills[pills.length - 1];
    const linksWidth = last.offsetLeft + last.offsetWidth - first.offsetLeft;
    // Text width scales with font size, so this holds whatever size the logo is mid-animation.
    const fontSize =
      parseFloat(getComputedStyle(logo).fontSize) || LOGO_TOP_SIZE;
    const logoWidth = (logo.offsetWidth / fontSize) * LOGO_COMPACT_SIZE;
    setCompactWidth(
      Math.ceil(
        COMPACT_PAD_LEFT +
          logoWidth +
          COMPACT_GAP +
          linksWidth +
          COMPACT_PAD_RIGHT,
      ),
    );
  }, []);

  useLayoutEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
      setIsSmallHeight(window.innerHeight < 700);
      if (window.innerWidth >= MOBILE_BREAKPOINT) setMobileMenuOpen(false);
      setScrolled(window.scrollY >= SCROLL_THRESHOLD);
      setNearHero(window.scrollY < window.innerHeight + HERO_MARGIN);
      setLogoOnDark(logoOverDark(logoRef.current));
      measure();
    };
    handleResize();
    document.fonts?.ready.then(measure);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [measure]);

  useEffect(() => {
    let frame = 0;
    const handleScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setScrolled(window.scrollY >= SCROLL_THRESHOLD);
        setNearHero(window.scrollY < window.innerHeight + HERO_MARGIN);
        setLogoOnDark(logoOverDark(logoRef.current));
      });
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (!navRef.current?.contains(event.target as Node))
        setMobileMenuOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("click", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("click", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [mobileMenuOpen]);

  // Publish the compact bar's width, so the company logo strip can line up with it.
  useEffect(() => {
    const root = document.documentElement;
    if (isMobile) root.style.setProperty("--nav-compact-width", `calc(100% - ${MOBILE_INSET * 2}px)`);
    else if (compactWidth) root.style.setProperty("--nav-compact-width", `${compactWidth}px`);
  }, [isMobile, compactWidth]);

  const topHeight = isMobile || isSmallHeight ? TOP_HEIGHT_SHORT : TOP_HEIGHT;
  const height = compact
    ? isMobile
      ? COMPACT_HEIGHT_MOBILE
      : COMPACT_HEIGHT
    : topHeight;
  const width = !compact
    ? "100%"
    : isMobile
      ? `calc(100% - ${MOBILE_INSET * 2}px)`
      : compactWidth
        ? `${compactWidth}px`
        : "100%";
  const pullDown = compact ? (isMobile ? PULL_DOWN_MOBILE : PULL_DOWN) : 0;

  const renderItem = (item: NavItem, baseClassName: string, key?: string) => {
    const className = item.primary
      ? `${baseClassName} nav-pill-primary`
      : baseClassName;
    return "section" in item ? (
      <button
        key={key}
        type="button"
        onClick={() => handleToClick(item.section)}
        className={className}
      >
        {item.label}
        {item.primary && <NewPageArrow />}
      </button>
    ) : (
      <NavigationLink
        key={key}
        text={item.label}
        href={item.href}
        className={className}
        current={pathname === item.href}
        newPage
        onClick={() => setMobileMenuOpen(false)}
      />
    );
  };

  return (
    <>
      <div className="site-navbar-wrapper h-16 lg:h-28" aria-hidden="true" />
      {/* The landing video behind the compact bar, for its glass (paintBarMirror). It has to be a
          child of the page's root, like the bar; never shown itself. */}
      {isHome && (
        <canvas
          ref={barMirrorRef}
          className="nav-bar-mirror"
          aria-hidden="true"
        />
      )}
      <nav
        ref={navRef}
        aria-label="Main"
        className={`site-navbar fixed inset-x-0 top-0 mx-auto z-50 flex items-center gap-1.5 ${
          compact
            ? isMobile
              ? "pl-[18px] pr-1.5"
              : "pl-[22px] pr-2"
            : "px-4 lg:px-12"
        }`}
        data-compact={compact || undefined}
        data-glass={glass}
        data-logo-light={(isHome && logoOnDark !== null) || undefined}
        // Over a dark section the compact bar gets a dark veil. Its glass can't show that section
        // reliably: the glass photographs it with its pinned (sticky) content where it would be
        // unpinned, so the wrong part of it passes behind the bar.
        data-over-dark={(isHome && logoOnDark === "section") || undefined}
        data-pill-glass={isHome ? pillGlass : undefined}
        style={{
          width,
          height,
          transform: `translateY(${pullDown}px)`,
          ["--nav-radius" as string]: `${radius}px`,
        }}
      >
        <span className="nav-layer nav-veil" aria-hidden="true" />
        {/* What the buttons' glass refracts at the top of the home page: usePillGlass paints the
            landing video behind the bar into it every frame. Never shown itself. */}
        {isHome && (
          <canvas ref={mirrorRef} className="nav-mirror" aria-hidden="true" />
        )}

        <Logo ref={logoRef} isScrolled={compact} />

        {/* Direct children of <nav> (no list wrapper): the glass library needs each button to be
            a child of its root. The call to action is set apart with extra space. */}
        {NAV_ITEMS.map((item) =>
          renderItem(
            item,
            // Written out in full so Tailwind's class scanner sees each class.
            item.primary
              ? "nav-pill hidden lg:inline-flex ml-16"
              : "nav-pill hidden lg:inline-flex",
            item.label,
          ),
        )}

        <button
          type="button"
          className="nav-pill nav-burger lg:hidden"
          onClick={() => setMobileMenuOpen((open) => !open)}
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-menu"
          data-open={mobileMenuOpen || undefined}
        >
          <i />
          <i />
          <i />
        </button>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              key="mobile-menu"
              id="mobile-menu"
              className={`nav-menu lg:hidden ${compact ? "inset-x-0" : "inset-x-3"}`}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={
                reduceMotion
                  ? { duration: 0.15, ease: "linear" }
                  : {
                      duration: 0.25,
                      ease: [0.32, 0.72, 0, 1],
                      opacity: { duration: 0.25, ease: [0, 0, 0.2, 1] },
                    }
              }
            >
              {NAV_ITEMS.map((item) => (
                <div key={item.label}>
                  {renderItem(item, "nav-pill nav-menu-item")}
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </>
  );
}
