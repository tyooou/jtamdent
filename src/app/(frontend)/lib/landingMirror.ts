import type { GlassCapture } from "../hooks/useLiquidGlass";

// Mirrors the landing video into a canvas for the navbar's liquid glass. The glass library only
// refracts its root's children, and the landing video is mounted in the layout, outside the page,
// so the glass can't see it. A canvas inside the glass's root, repainted every frame with the
// video pixels behind it, stands in for it. The landing video needs crossOrigin="anonymous".

/**
 * The landing video's grade, applied by LandingVideo's overlays and reproduced here so the glass
 * matches what is on screen. A clinical look: most of the colour taken out (a grey layer in the
 * `saturation` blend mode, at `desaturate` strength), then a cool slate tint that also darkens it
 * for the white headline.
 */
export const HERO_GRADE = {
  desaturate: 0.2,
  tint: "rgb(15, 23, 42)", // Tailwind slate-900
  tintOpacity: 0.4,
};
// Canvas resolution cap; the mirror is blurred and refracted, so 2x is plenty.
const MAX_DPR = 2;

// The slogan over the video (Slogan's data-landing-slogan), rasterised once by the glass's snapshot
// tool and redrawn every frame at its current position, so it follows the parallax. Taken again
// when its size changes (a resize, the fonts loading).
let slogan: {
  el: Element;
  w: number;
  h: number;
  bitmap: HTMLCanvasElement | null;
} | null = null;
let sloganPending = false;

function sloganSnapshot(
  el: HTMLElement,
  capture?: GlassCapture,
): HTMLCanvasElement | null {
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  const fresh = slogan?.el === el && slogan.w === w && slogan.h === h;
  if (!fresh && !sloganPending && capture?.captureToCanvas && w > 0 && h > 0) {
    sloganPending = true;
    capture
      .captureToCanvas(el, w, h)
      .then((bitmap) => {
        slogan = { el, w, h, bitmap };
      })
      .catch(() => {})
      .finally(() => {
        sloganPending = false;
      });
  }
  // Until the new one is ready, a stale snapshot of the same element beats none.
  return slogan?.el === el ? slogan.bitmap : null;
}

/**
 * Paints the part of the landing video that lies behind `area` (a viewport rect) into `canvas`,
 * sized to match `area`, with the video's object-cover crop and the hero overlay. Outside the
 * hero the canvas is filled with `background`, or left transparent when it is omitted. With
 * `capture` (the glass's snapshot tool) the slogan is painted over the video too.
 */
export function paintLandingVideo(
  canvas: HTMLCanvasElement,
  area: DOMRect,
  background?: string,
  capture?: GlassCapture,
) {
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
  const w = Math.max(1, Math.round(area.width * dpr));
  const h = Math.max(1, Math.round(area.height * dpr));
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
  }

  const video = document.querySelector<HTMLVideoElement>(
    "video[data-landing-video]",
  );
  // The hero container clips the video (it is shifted by the parallax) and holds the overlay.
  const hero = video?.parentElement;
  if (!video || !hero) return;
  const hr = hero.getBoundingClientRect();
  if (hr.bottom <= area.top || hr.top >= area.bottom || hr.width === 0) return;

  // Work in CSS pixels relative to the area.
  ctx.scale(w / area.width, h / area.height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(hr.left - area.left, hr.top - area.top, hr.width, hr.height);
  ctx.clip();
  ctx.fillStyle = "#000";
  ctx.fillRect(hr.left - area.left, hr.top - area.top, hr.width, hr.height);
  if (video.readyState >= 2 && video.videoWidth) {
    const vr = video.getBoundingClientRect();
    const scale = Math.max(
      vr.width / video.videoWidth,
      vr.height / video.videoHeight,
    );
    const dw = video.videoWidth * scale;
    const dh = video.videoHeight * scale;
    ctx.drawImage(
      video,
      vr.left - area.left + (vr.width - dw) / 2,
      vr.top - area.top + (vr.height - dh) / 2,
      dw,
      dh,
    );
  }
  // Same order and blending as the overlays in LandingVideo.
  ctx.globalCompositeOperation = "saturation";
  ctx.globalAlpha = HERO_GRADE.desaturate;
  ctx.fillStyle = "#808080";
  ctx.fillRect(hr.left - area.left, hr.top - area.top, hr.width, hr.height);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = HERO_GRADE.tintOpacity;
  ctx.fillStyle = HERO_GRADE.tint;
  ctx.fillRect(hr.left - area.left, hr.top - area.top, hr.width, hr.height);
  ctx.globalAlpha = 1;

  const sloganEl = hero.querySelector<HTMLElement>("[data-landing-slogan]");
  if (sloganEl) {
    const sr = sloganEl.getBoundingClientRect();
    const bitmap =
      sr.bottom > area.top && sr.top < area.bottom
        ? sloganSnapshot(sloganEl, capture)
        : null;
    if (bitmap && bitmap.width > 0)
      ctx.drawImage(
        bitmap,
        sr.left - area.left,
        sr.top - area.top,
        sr.width,
        sr.height,
      );
  }
  ctx.restore();
}
