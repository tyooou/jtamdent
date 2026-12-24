"use client";

import { useEffect, useState, type RefObject } from "react";
import type { GlassConfig } from "@ybouane/liquidglass";
import type { GlassStatus } from "./useLiquidGlass";

type Instance = { destroy(): void; markChanged(element?: HTMLElement): void };

// The hero's darkening overlay (LandingVideo: bg-black opacity-40), reproduced in the mirror so
// the buttons refract the video as it actually looks behind them.
const HERO_OVERLAY = 0.4;
// Keep refreshing this long after leaving the top, so the buttons' fade-out isn't frozen.
const TAIL_MS = 400;
// Canvas resolution cap; the mirror is blurred and refracted, so 2x is plenty.
const MAX_DPR = 2;

const PILL_GLASS: Partial<GlassConfig> = {
  blurAmount: 0.15,
  edgeHighlight: 0.12,
  shadowOpacity: 0.2,
  shadowSpread: 8,
  shadowOffsetY: 2,
};
// "Talk to Us": darker glass. Only slightly darker, with a stronger rim: the video behind it is
// already dimmed by the hero overlay, so more darkening reads as solid black.
const PRIMARY_GLASS: Partial<GlassConfig> = {
  ...PILL_GLASS,
  brightness: -0.5,
  edgeHighlight: 0.3,
};

/**
 * Draws the part of the landing video behind `nav` into `canvas`, matching the video's
 * object-cover crop and the hero overlay. Black when the video isn't playable yet.
 */
function drawMirror(nav: HTMLElement, canvas: HTMLCanvasElement) {
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
  const w = Math.max(1, Math.round(nav.offsetWidth * dpr));
  const h = Math.max(1, Math.round(nav.offsetHeight * dpr));
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);

  const video = document.querySelector<HTMLVideoElement>(
    "video[data-landing-video]",
  );
  if (video && video.readyState >= 2 && video.videoWidth) {
    const vr = video.getBoundingClientRect();
    const nr = nav.getBoundingClientRect();
    const scale = Math.max(
      vr.width / video.videoWidth,
      vr.height / video.videoHeight,
    );
    const left = vr.left + (vr.width - video.videoWidth * scale) / 2;
    const top = vr.top + (vr.height - video.videoHeight * scale) / 2;
    ctx.drawImage(
      video,
      (nr.left - left) / scale,
      (nr.top - top) / scale,
      nr.width / scale,
      nr.height / scale,
      0,
      0,
      w,
      h,
    );
  }
  ctx.fillStyle = `rgba(0, 0, 0, ${HERO_OVERLAY})`;
  ctx.fillRect(0, 0, w, h);
}

/**
 * WebGL liquid glass on each navbar button (`.nav-pill` direct children of the nav) while the bar
 * sits over the landing video at the top of the home page.
 *
 * This is a second LiquidGlass instance with the nav as its root. The library can only refract
 * its root's children, and the landing video lives in the layout, outside the page. So
 * `mirrorRef` is a hidden canvas inside the nav that this hook repaints each frame with the video
 * pixels behind the bar; the library draws canvases directly, so the buttons bend the live video.
 * The landing video needs crossOrigin="anonymous" for this (otherwise the canvas is tainted).
 *
 * `layoutKey` restarts it when the set of visible buttons changes (the mobile breakpoint).
 */
export function usePillGlass(
  navRef: RefObject<HTMLElement | null>,
  mirrorRef: RefObject<HTMLCanvasElement | null>,
  {
    enabled,
    atTop,
    layoutKey,
  }: { enabled: boolean; atTop: boolean; layoutKey: string },
): GlassStatus {
  const [status, setStatus] = useState<GlassStatus>("pending");
  const [instance, setInstance] = useState<Instance | null>(null);

  useEffect(() => {
    const nav = navRef.current;
    const mirror = mirrorRef.current;
    if (!enabled || !nav || !mirror) return;

    let created: Instance | null = null;
    let cancelled = false;
    let retry = 0;
    const start = async () => {
      try {
        const pills = Array.from(
          nav.querySelectorAll<HTMLElement>(":scope > .nav-pill"),
        ).filter((pill) => pill.offsetWidth > 0);
        // The navbar is hidden while the landing splash shows (body.landing-loading); wait for it.
        if (pills.length === 0) {
          retry = window.setTimeout(start, 300);
          return;
        }
        for (const pill of pills) {
          const radius = pill.offsetHeight / 2;
          const material = pill.classList.contains("nav-pill-primary")
            ? PRIMARY_GLASS
            : PILL_GLASS;
          pill.dataset.config = JSON.stringify({
            ...material,
            cornerRadius: radius,
            zRadius: radius,
          });
        }
        drawMirror(nav, mirror);
        const { LiquidGlass } = await import("@ybouane/liquidglass");
        if (cancelled) return;
        const result = (await LiquidGlass.init({
          root: nav,
          glassElements: pills,
        })) as unknown as Instance;
        if (cancelled) {
          result.destroy();
          return;
        }
        created = result;
        setInstance(result);
      } catch (err) {
        console.warn("Navbar button glass unavailable:", err);
        if (!cancelled) setStatus("failed");
      }
    };
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(start, { timeout: 1500 })
      : window.setTimeout(start, 200);

    return () => {
      cancelled = true;
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      window.clearTimeout(retry);
      created?.destroy();
      setInstance(null);
      setStatus("pending");
    };
  }, [navRef, mirrorRef, enabled, layoutKey]);

  // While at the top (and briefly after), repaint the mirror and re-render the buttons each frame.
  useEffect(() => {
    const nav = navRef.current;
    const mirror = mirrorRef.current;
    if (!instance || !nav || !mirror) return;
    let frame = 0;
    let firstFrames = 2;
    const until = atTop ? Infinity : performance.now() + TAIL_MS;
    const tick = () => {
      drawMirror(nav, mirror);
      instance.markChanged(mirror);
      // Report ready two frames in, once the shader has drawn real content.
      if (firstFrames > 0 && --firstFrames === 0) setStatus("ready");
      if (performance.now() < until) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [navRef, mirrorRef, instance, atTop]);

  return status;
}
