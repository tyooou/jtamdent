"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useLiquidGlass } from "../hooks/useLiquidGlass";

type MediaFiltersProps = {
  categories: string[];
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
};

// Same shape as the navbar's compact bar: a 52px capsule whose buttons sit 8px in from its edge.
const HEIGHT = 52;
const PAD_LEFT = 20; // before the "Show" label
const PAD_RIGHT = 8; // after the last button
const MOBILE_BREAKPOINT = 768;

// The navbar's glass material (NavigationBar's glassConfig), as a capsule.
const GLASS = {
  cornerRadius: HEIGHT / 2,
  zRadius: HEIGHT / 2,
  blurAmount: 0.9,
  refraction: 0.3,
  shadowOpacity: 0.16,
  shadowSpread: 14,
  shadowOffsetY: 4,
};

/**
 * The category filter above the photo and video grids. It sticks below the navbar, and once stuck
 * it turns into a liquid-glass capsule like the navbar: it narrows to fit its buttons (desktop),
 * rounds off, and the glass fades in. Scrolling back up reverses it.
 *
 * The element is the glass element for `useLiquidGlass`, so it must stay a direct child of the
 * section (the library's root). Its height never changes, so sticking doesn't move the grid.
 */
export default function MediaFilters({
  categories,
  selectedCategory,
  onCategoryChange,
}: MediaFiltersProps) {
  const barRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [compactWidth, setCompactWidth] = useState(0);
  const glass = useLiquidGlass(barRef, GLASS);

  // The capsule hugs the label and buttons; their width doesn't depend on the bar's own width.
  const measure = useCallback(() => {
    const content = contentRef.current;
    if (!content) return;
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    setCompactWidth(Math.ceil(PAD_LEFT + content.offsetWidth + PAD_RIGHT));
  }, []);

  useLayoutEffect(() => {
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  // Stuck = scrolled up to its sticky offset (the `top` below), which is where it stops.
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      const top = parseFloat(getComputedStyle(bar).top) || 0;
      setStuck(bar.getBoundingClientRect().top <= top + 0.5);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    frame = requestAnimationFrame(check);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Mobile keeps the full width: the section's padding already makes it about as wide as the
  // navbar's capsule there.
  const width =
    stuck && !isMobile && compactWidth ? `${compactWidth}px` : "100%";

  return (
    <div
      ref={barRef}
      // Sticks 12px below the compact navbar (56px + 12px pull-down; 52px + 8px on mobile).
      className="media-filters sticky top-[68px] md:top-20 z-20 mx-auto my-2 flex items-center"
      data-stuck={stuck || undefined}
      data-glass={glass}
      style={{
        width,
        height: HEIGHT,
        paddingLeft: stuck ? PAD_LEFT : 0,
        paddingRight: stuck ? PAD_RIGHT : 0,
      }}
    >
      <span className="media-filters-veil" aria-hidden="true" />
      <div
        ref={contentRef}
        className="flex items-center gap-3 w-full md:w-auto"
      >
        <span className="text-sm text-gray-600">Show</span>
        <div className="flex flex-1 md:flex-none gap-2">
          {categories.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={selectedCategory === option}
              className="media-filter flex-1 md:flex-none"
              onClick={() => onCategoryChange(option)}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
