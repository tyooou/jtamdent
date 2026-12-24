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
  capture?: { captureElement(element: HTMLElement, force?: boolean): Promise<void> };
};

// Wait this long after the last change in a section before re-photographing it, so a burst of
// updates (a count-up, a grid filling in) costs one capture.
const RECAPTURE_DELAY = 300;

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

  const recapture = (node: Node | null) => {
    const section = sectionOf(node);
    if (!section) return;
    window.clearTimeout(timers.get(section));
    timers.set(
      section,
      window.setTimeout(() => {
        timers.delete(section);
        // force=true keeps the old snapshot on screen until the new one is ready.
        instance.capture?.captureElement(section, true).catch(() => {});
        instance.markChanged(section);
      }, RECAPTURE_DELAY),
    );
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

  return () => {
    observer.disconnect();
    root.removeEventListener("load", onLoad, true);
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

export function useLiquidGlass(
  glassRef: RefObject<HTMLElement | null>,
  config: Partial<GlassConfig>,
): GlassStatus {
  const [status, setStatus] = useState<GlassStatus>("pending");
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
        const created = (await LiquidGlass.init({ root, glassElements: [el] })) as unknown as Instance;
        if (cancelled) {
          created.destroy();
          return;
        }
        instance = created;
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
      instance?.destroy();
    };
  }, [glassRef]);

  return status;
}
