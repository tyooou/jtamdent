"use client";

import { useEffect, type ReactNode } from "react";
import { pauseSmoothScroll, resumeSmoothScroll } from "../lib/smoothScroll";

type LightboxProps = {
  onClose: () => void;
  /** Shown as prev/next arrows when provided; pass undefined at either end of the list. */
  onPrev?: () => void;
  onNext?: () => void;
  title?: string | null;
  description?: string | null;
  children: ReactNode;
};

const Chevron = ({ d }: { d: string }) => (
  <svg className="w-6 h-6 md:w-8 md:h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={d} />
  </svg>
);

const arrowClass =
  "absolute top-1/2 -translate-y-1/2 bg-black/50 text-white p-2 md:p-3 min-w-[40px] min-h-[40px] md:min-w-[48px] md:min-h-[48px] rounded-full z-50 transition-all duration-200 hover:bg-black/90 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-white flex items-center justify-center cursor-pointer";

/** Full-screen viewer for one photo or video. Closes on backdrop click or Escape. */
export default function Lightbox({ onClose, onPrev, onNext, title, description, children }: LightboxProps) {
  useEffect(() => {
    document.body.classList.add("overflow-hidden");
    // overflow-hidden doesn't stop Lenis, which scrolls the window itself.
    pauseSmoothScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onPrev?.();
      if (e.key === "ArrowRight") onNext?.();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.classList.remove("overflow-hidden");
      resumeSmoothScroll();
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, onPrev, onNext]);

  return (
    <div
      className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title || "Media viewer"}
      onClick={onClose}
    >
      {onPrev && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPrev();
          }}
          className={`${arrowClass} left-1 md:left-6`}
          style={{ touchAction: "manipulation" }}
          aria-label="Previous"
        >
          <Chevron d="M15 19l-7-7 7-7" />
        </button>
      )}
      {onNext && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onNext();
          }}
          className={`${arrowClass} right-1 md:right-6`}
          style={{ touchAction: "manipulation" }}
          aria-label="Next"
        >
          <Chevron d="M9 5l7 7-7 7" />
        </button>
      )}
      <div
        className="relative max-w-[90vw] max-h-[85vh] rounded-xl overflow-hidden flex items-center justify-center mx-2 sm:mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-2 right-2 sm:top-4 sm:right-4 text-white bg-black/80 p-1.5 sm:p-2 rounded-full hover:bg-red-400 transition-all z-20 focus:outline-none focus:ring-2 focus:ring-red-400 cursor-pointer"
          aria-label="Close"
        >
          <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        {children}
        {(title || description) && (
          <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-4 sm:px-6 py-4 sm:py-5 text-left pointer-events-none">
            {title && <h3 className="text-lg sm:text-xl md:text-2xl font-bold text-white mb-2">{title}</h3>}
            {description && <p className="text-sm sm:text-base text-white/80 leading-relaxed">{description}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
