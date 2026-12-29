"use client";

import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import Image, { type ImageProps } from "next/image";
import { useMotionValue, useReducedMotion, useSpring } from "framer-motion";

// How the light follows the pointer, and how far it may rise from the bottom edge (as a share of
// the height) when the pointer is at the top, so it lights the sides but stays "from below".
const SPRING = { stiffness: 220, damping: 28, mass: 0.6 };
const MAX_RISE = 0.3;

type SurfaceProps = {
  children: ReactNode;
  /** Classes for the wrapper, e.g. its size or position. */
  className?: string;
  /** Corner radius in px, which the highlights follow. */
  radius?: number;
  /** Multiplies the highlights' opacity. */
  intensity?: number;
  /** When false, the light stays at the bottom centre. */
  interactive?: boolean;
};

/**
 * Lights its children like a thin slab of glass lit from below: a 1px highlight along the bottom
 * edge, brightest at the light, a soft glow rising from the bottom and a faint highlight along the
 * top. With a mouse or pen, the light moves along the edge towards the pointer. The position goes
 * straight to CSS custom properties (--light-x, --light-y), so moving the pointer doesn't
 * re-render. Touch input and reduced motion leave it at the bottom centre. Styles: `.glass-*` in
 * globals.css.
 */
export function GlassSurface({ children, className = "", radius = 20, intensity = 1, interactive = true }: SurfaceProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const x = useMotionValue(0.5);
  const y = useMotionValue(1);
  const springX = useSpring(x, SPRING);
  const springY = useSpring(y, SPRING);
  const live = interactive && !reduceMotion;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const offX = springX.on("change", (v) => el.style.setProperty("--light-x", `${v * 100}%`));
    const offY = springY.on("change", (v) => el.style.setProperty("--light-y", `${v * 100}%`));
    return () => {
      offX();
      offY();
    };
  }, [springX, springY]);

  // Back to rest if it stops following (reduced motion switched on, or `interactive` turned off).
  useEffect(() => {
    if (live) return;
    x.set(0.5);
    y.set(1);
  }, [live, x, y]);

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!live || event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
    const py = Math.min(Math.max((event.clientY - rect.top) / rect.height, 0), 1);
    x.set(px);
    y.set(1 - (1 - py) * MAX_RISE);
  };

  const onPointerLeave = () => {
    x.set(0.5);
    y.set(1);
  };

  // Set once and never changed by React afterwards, so its re-renders don't undo the spring's
  // writes.
  const style = {
    borderRadius: radius,
    "--light-x": "50%",
    "--light-y": "100%",
    "--glass-intensity": intensity,
  } as CSSProperties;

  return (
    <div
      ref={ref}
      className={`glass-surface ${className}`}
      style={style}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      {children}
      <div className="glass-glow" aria-hidden="true" />
      <div className="glass-edge" aria-hidden="true" />
    </div>
  );
}

type GlassImageProps = Omit<ImageProps, "className"> &
  Omit<SurfaceProps, "children"> & {
    alt: string;
    /** Classes for the image itself. */
    imageClassName?: string;
  };

/** A next/image inside a GlassSurface. Props other than the surface's go to the image. */
export default function GlassImage({ className, radius, intensity, interactive, imageClassName, alt, ...image }: GlassImageProps) {
  return (
    <GlassSurface className={className} radius={radius} intensity={intensity} interactive={interactive}>
      <Image alt={alt} className={imageClassName} {...image} />
    </GlassSurface>
  );
}
