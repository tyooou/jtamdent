"use client";

import { useEffect, useState, type RefObject } from "react";
import type { GlassConfig } from "@ybouane/liquidglass";

/**
 * The parts of a LiquidGlass instance this hook uses. `capture` is internal to the library: it
 * has no public way to re-photograph a section, so this relies on 1.0.3's internals. package.json
 * pins that exact version; check `HtmlCapture.captureElement` before upgrading.
 */
type Instance = {
  destroy(): void;
  markChanged(element?: HTMLElement): void;
  capture?: GlassCapture;
};

/**
 * Destroys a LiquidGlass instance and frees its WebGL context. The library's destroy() deletes
 * its buffers and programs but leaves the context alive until garbage collection, and browsers
 * cap how many a page may hold (Safari's cap is low). Every remount (the mobile breakpoint, page
 * changes, hot reloads in dev) makes a new one, so without this they pile up until a new instance
 * can't compile its shaders ("attachShader must be an instance of WebGLShader"). `renderer.gl` is
 * internal to 1.0.3, like `capture` above.
 */
export function destroyGlass(instance: { destroy(): void } | null | undefined) {
  if (!instance) return;
  const gl = (instance as { renderer?: { gl?: WebGLRenderingContext | null } }).renderer?.gl;
  instance.destroy();
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
}

// Waits before each retry of a failed start, in ms.
const RETRY_DELAYS = [1000, 3000];

/**
 * LiquidGlass.init, tried again (after RETRY_DELAYS) if it throws. A new WebGL context can come
 * up already lost when the page is at the browser's context limit, and the library then fails to
 * compile its shaders; the browser frees contexts as old ones are collected, so a later attempt
 * often succeeds. Resolves null if `cancelled()` turns true meanwhile; throws the last error.
 */
export async function initGlass<T>(init: () => Promise<T>, cancelled: () => boolean): Promise<T | null> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await init();
    } catch (err) {
      if (attempt >= RETRY_DELAYS.length) throw err;
      await new Promise((resolve) => window.setTimeout(resolve, RETRY_DELAYS[attempt]));
      if (cancelled()) return null;
    }
  }
}

/** The library's internal page-snapshot tool (`HtmlCapture`), as used here. */
export type GlassCapture = {
    captureElement(element: HTMLElement, force?: boolean): Promise<void>;
    // Rasterises an element by itself (transparent where it has no background).
    captureToCanvas?(element: HTMLElement, cssW: number, cssH: number): Promise<HTMLCanvasElement | null>;
    // Sections with a snapshot in progress. captureElement silently ignores a request for one.
    _capturing?: Set<HTMLElement>;
};

// Dispatched (bubbling) from an element whose look changed in a way the glass can't detect, such as
// a framer-motion animation that ran off the main thread. See refreshGlass.
const REFRESH_EVENT = "liquidglass:refresh";

/**
 * Tells any liquid glass over `element` to re-photograph it. For changes the glass can't detect by
 * itself: it watches DOM mutations and image loads, but framer-motion runs many animations through
 * the Web Animations API, which changes neither (the recent works carousel sliding, for example).
 */
export function refreshGlass(element: Element | null) {
  element?.dispatchEvent(new Event(REFRESH_EVENT, { bubbles: true }));
}

// Wait this long after the last change in a section before re-photographing it, so a burst of
// updates (a count-up, a grid filling in) costs one capture. Longer than the media fade-in
// (400ms, .media-fade in globals.css), so the snapshot is taken once a loaded image's skeleton
// background has cleared.
const RECAPTURE_DELAY = 500;

/**
 * Re-photographs a section of the page whenever its content changes. The library photographs each
 * of the root's children once and never notices changes inside them, so without this the glass
 * keeps refracting whatever was there at startup (often a loading state).
 */
function watchContent(root: HTMLElement, glass: HTMLElement, instance: Instance): () => void {
  const timers = new Map<HTMLElement, number>();

  const sectionOf = (node: Node | null): HTMLElement | null => {
    let el = node instanceof Element ? node : (node?.parentElement ?? null);
    while (el && el.parentElement !== root) el = el.parentElement;
    return el instanceof HTMLElement && el !== glass ? el : null;
  };

  const schedule = (section: HTMLElement) => {
    window.clearTimeout(timers.get(section));
    timers.set(
      section,
      window.setTimeout(() => {
        timers.delete(section);
        // The library drops a request while a snapshot of the section is still being taken, and
        // that one started before this change. A large section (a photo grid) takes long enough
        // for this to happen, leaving the glass on a stale snapshot, so try again later.
        if (instance.capture?._capturing?.has(section)) {
          schedule(section);
          return;
        }
        // force=true keeps the old snapshot on screen until the new one is ready.
        instance.capture?.captureElement(section, true).catch(() => {});
        instance.markChanged(section);
      }, RECAPTURE_DELAY),
    );
  };

  const recapture = (node: Node | null) => {
    const section = sectionOf(node);
    if (section) schedule(section);
  };

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) recapture(mutation.target);
  });
  observer.observe(root, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["class", "style", "src", "srcset", "hidden"],
  });
  // Images and video posters finishing loading don't mutate the DOM. `load` doesn't bubble.
  const onLoad = (event: Event) => recapture(event.target as Node);
  root.addEventListener("load", onLoad, true);
  root.addEventListener(REFRESH_EVENT, onLoad);

  return () => {
    observer.disconnect();
    root.removeEventListener("load", onLoad, true);
    root.removeEventListener(REFRESH_EVENT, onLoad);
    for (const id of timers.values()) window.clearTimeout(id);
  };
}

/**
 * Re-renders the glass while the page scrolls under it or it animates. The library only re-renders
 * when something marks it dirty (a config change, a resize, a drag, a new snapshot); scrolling
 * doesn't, because it expects glass to move inside a still root. Without this a fixed bar keeps
 * showing whatever was behind it when it last rendered.
 */
function followMotion(glass: HTMLElement, instance: Instance): () => void {
  let until = 0;
  let frame = 0;
  const tick = () => {
    instance.markChanged(glass);
    frame = performance.now() < until ? requestAnimationFrame(tick) : 0;
  };
  const keepRendering = (ms: number) => {
    until = Math.max(until, performance.now() + ms);
    if (!frame) frame = requestAnimationFrame(tick);
  };
  // A short tail after the last scroll event covers momentum scrolling's final frames.
  const onScroll = () => keepRendering(150);
  // The bar's morph is 500ms; cover it whole even after scrolling has stopped.
  const onTransition = (event: TransitionEvent) => {
    if (event.target === glass) keepRendering(600);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  glass.addEventListener("transitionrun", onTransition);
  keepRendering(0);
  return () => {
    window.removeEventListener("scroll", onScroll);
    glass.removeEventListener("transitionrun", onTransition);
    cancelAnimationFrame(frame);
  };
}

/**
 * Renders WebGL liquid glass (`@ybouane/liquidglass`) behind the element in `glassRef`.
 *
 * The library refracts the glass element's siblings, so that element must be a direct child of
 * the page's root element (the page's outermost `<div>`), which becomes the library's root.
 * Cross-origin images and videos inside the root need `crossOrigin="anonymous"`, or drawing them
 * taints the canvas and WebGL can't read it.
 *
 * It starts once the browser is idle after the page mounts, so it is ready before the first scroll
 * turns the bar into glass. Returns "pending" while it starts, "ready" once the shader has drawn its
 * first frame (so the caller can fade the glass in without it popping), or "failed" when WebGL or
 * the page capture isn't available.
 */
export type GlassStatus = "pending" | "ready" | "failed";

/**
 * A canvas among the root's children that the glass should show live, repainted every frame while
 * `active` (the landing video mirror; see lib/landingMirror.ts). `paint` must be a stable function.
 * When it stops being active the canvas is cleared, so a stale frame never stays in the glass.
 */
export type LiveCanvas = {
  ref: RefObject<HTMLCanvasElement | null>;
  active: boolean;
  // `capture` is the instance's snapshot tool, for painting HTML into the canvas.
  paint: (canvas: HTMLCanvasElement, capture?: GlassCapture) => void;
};

export function useLiquidGlass(
  glassRef: RefObject<HTMLElement | null>,
  config: Partial<GlassConfig>,
  live?: LiveCanvas,
): GlassStatus {
  const [status, setStatus] = useState<GlassStatus>("pending");
  const [instance, setInstance] = useState<Instance | null>(null);
  const configJson = JSON.stringify(config);

  // The library re-reads `data-config` through a MutationObserver, so updates apply live.
  useEffect(() => {
    if (glassRef.current) glassRef.current.dataset.config = configJson;
  }, [glassRef, configJson]);

  useEffect(() => {
    const el = glassRef.current;
    const root = el?.parentElement;
    if (!el || !root) return;

    let instance: Instance | null = null;
    let stopWatching: (() => void) | null = null;
    let cancelled = false;
    let frame = 0;
    const start = async () => {
      try {
        const { LiquidGlass } = await import("@ybouane/liquidglass");
        if (cancelled) return;
        const created = (await initGlass(() => LiquidGlass.init({ root, glassElements: [el] }), () => cancelled)) as unknown as Instance | null;
        if (!created) return;
        if (cancelled) {
          destroyGlass(created);
          return;
        }
        instance = created;
        setInstance(created);
        const stopContent = watchContent(root, el, created);
        const stopMotion = followMotion(el, created);
        stopWatching = () => {
          stopContent();
          stopMotion();
        };
        // The render loop draws on its next frame; report ready one frame after that, so the
        // canvas is never shown before it has content.
        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(() => {
            if (!cancelled) setStatus("ready");
          });
        });
      } catch (err) {
        console.warn("Liquid glass unavailable, the navbar will use solid white:", err);
        if (!cancelled) setStatus("failed");
      }
    };
    // Start when the browser is idle, so the first capture doesn't compete with page load.
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(start, { timeout: 1500 })
      : window.setTimeout(start, 200);

    return () => {
      cancelled = true;
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      cancelAnimationFrame(frame);
      stopWatching?.();
      destroyGlass(instance);
      setInstance(null);
    };
  }, [glassRef]);

  const liveRef = live?.ref;
  const liveActive = live?.active ?? false;
  const livePaint = live?.paint;
  useEffect(() => {
    const canvas = liveRef?.current;
    if (!instance || !canvas || !livePaint || !liveActive) return;
    let frame = 0;
    const tick = () => {
      livePaint(canvas, instance.capture);
      instance.markChanged(canvas);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
      instance.markChanged(canvas);
    };
  }, [instance, liveRef, liveActive, livePaint]);

  return status;
}
