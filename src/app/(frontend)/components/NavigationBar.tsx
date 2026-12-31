"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import Logo from "./Logo";
import NavigationLink, { NewPageArrow } from "./NavigationLink";
import { scrollToSection } from "../lib/dom";
import { transitionTo } from "./PageTransition";

// The bar turns into frosted glass past this scroll offset, and back below it.
const SCROLL_THRESHOLD = 40;
// Past this offset the bar slides up out of view while scrolling down, and back while scrolling
// up. Scroll movements smaller than HIDE_JITTER px are ignored, so it doesn't flicker.
const HIDE_AFTER = 300;
const HIDE_JITTER = 6;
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
  const overSection = [...document.querySelectorAll("[data-nav-dark]")].some(
    (el) => {
      const r = el.getBoundingClientRect();
      return r.top <= middle && r.bottom > middle;
    },
  );
  return overSection ? "section" : null;
}

// `primary` renders the item as a black pill (the call to action).
type NavItem = { primary?: boolean } & (
  { label: string; section: string } | { label: string; href: string }
);
// In the order the sections come on the home page, then the other pages, then the call to action.
const NAV_ITEMS: NavItem[] = [
  { label: "Testimonials", section: "testimonials" },
  { label: "Services", section: "services" },
  { label: "About", section: "about" },
  { label: "Photography", href: "/photography" },
  { label: "Videography", href: "/videography" },
  { label: "Talk to Us", section: "contact", primary: true },
];

export default function NavigationBar() {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const isHome = pathname === "/" || pathname === "";

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isSmallHeight, setIsSmallHeight] = useState(false);
  const [compactWidth, setCompactWidth] = useState(0);
  // Slid up out of view (scrolling down past HIDE_AFTER).
  const [hidden, setHidden] = useState(false);
  const lastScrollY = useRef(0);
  // The logo stays white over the landing video, also once the bar is compact.
  const [logoOnDark, setLogoOnDark] = useState<"hero" | "section" | null>(
    "hero",
  );

  const navRef = useRef<HTMLElement>(null);
  const logoRef = useRef<HTMLAnchorElement>(null);

  // "Testimonials" shows only once there are some to scroll to (the section renders nothing
  // without them). Same request as TestimonialsSection, so it's served from the same cache.
  const [hasTestimonials, setHasTestimonials] = useState(false);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/testimonials?limit=20")
      .then((res) => (res.ok ? res.json() : { docs: [] }))
      .then((data: { docs?: unknown[] }) => {
        if (!cancelled) setHasTestimonials((data.docs?.length ?? 0) > 0);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  const navItems = NAV_ITEMS.filter((item) => hasTestimonials || !("section" in item && item.section === "testimonials"));

  // Pages without the landing video have nothing to sit transparently over.
  const compact = scrolled || !isHome;
  const radius = (isMobile ? COMPACT_HEIGHT_MOBILE : COMPACT_HEIGHT) / 2;

  const handleToClick = (section: string) => {
    setMobileMenuOpen(false);
    if (isHome) {
      scrollToSection(section);
      return;
    }
    // Through the white page fade (PageTransition), so it matches link clicks.
    transitionTo("/");
    // The home page renders after the fade and navigation, and page scrolling stays locked until
    // the landing video's splash has gone (body.landing-loading). Retry until both, for up to
    // about five seconds.
    let attempts = 0;
    const tryScroll = () => {
      const element = document.getElementById(section);
      if (element && element.offsetTop > 0 && !document.body.classList.contains("landing-loading")) {
        scrollToSection(section);
      } else if (attempts < 300) {
        attempts++;
        requestAnimationFrame(tryScroll);
      }
    };
    setTimeout(tryScroll, 600);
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
      setLogoOnDark(logoOverDark(logoRef.current));
      measure();
    };
    handleResize();
    document.fonts?.ready.then(measure);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [measure]);

  // The compact bar hugs its buttons, so measure again when "Testimonials" comes or goes.
  useLayoutEffect(measure, [measure, hasTestimonials]);

  useEffect(() => {
    let frame = 0;
    const handleScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        setScrolled(y >= SCROLL_THRESHOLD);
        setLogoOnDark(logoOverDark(logoRef.current));
        if (y < HIDE_AFTER) {
          setHidden(false);
          lastScrollY.current = y;
        } else if (Math.abs(y - lastScrollY.current) >= HIDE_JITTER) {
          setHidden(y > lastScrollY.current);
          lastScrollY.current = y;
        }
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
  // Never hidden while its menu is open.
  const offScreen = hidden && !mobileMenuOpen;

  // Lets the photo and video filter bar, which sticks below the bar, move up into its place.
  useEffect(() => {
    const root = document.documentElement;
    if (offScreen) root.dataset.navHidden = "";
    else delete root.dataset.navHidden;
    return () => {
      delete root.dataset.navHidden;
    };
  }, [offScreen]);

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
      {/* Keeps other pages' content clear of the fixed bar. The home page starts with the landing
          video, which the bar sits over, so it doesn't need one. */}
      {!isHome && <div className="site-navbar-wrapper h-16 lg:h-28" aria-hidden="true" />}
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
        data-hidden={offScreen || undefined}
        // Tabbing into it brings it back.
        onFocus={() => setHidden(false)}
        // White over the landing video only while the bar is clear (at the top): the compact bar's
        // frosted glass is nearly white, so the logo stays black on it, except over a dark
        // section, where the bar has a dark veil.
        data-logo-light={(isHome && (logoOnDark === "section" || (!compact && logoOnDark === "hero"))) || undefined}
        // Over a dark section the compact bar's veil turns dark, so the white logo reads.
        data-over-dark={(isHome && logoOnDark === "section") || undefined}
        style={{
          width,
          height,
          // Hidden: slid up past the top edge, shadow and all.
          transform: offScreen ? "translateY(calc(-100% - 24px))" : `translateY(${pullDown}px)`,
          ["--nav-radius" as string]: `${radius}px`,
        }}
      >
        {/* The compact bar's frosted glass (.nav-veil in globals.css). */}
        <span className="nav-layer nav-veil glass-veil" aria-hidden="true" />

        <Logo ref={logoRef} isScrolled={compact} />

        {/* Direct children of <nav> (the styles select `.site-navbar > .nav-pill`). The call to
            action is set apart with extra space. */}
        {navItems.map((item) =>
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
              {navItems.map((item) => (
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
