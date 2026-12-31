"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { sanityImageUrl } from "@/lib/sanityImage";
import { useLoaded } from "../hooks/useLoaded";
import { useEasedPause } from "../hooks/useEasedPause";

type Company = {
  id: string;
  name: string;
  website: string | null;
  url: string;
  width: number;
  height: number;
};

// Logos render 56px tall (.company-logo); request them at 2x for high-density screens.
const LOGO_HEIGHT = 56;
// Scroll speed in px per second, so the pace is the same however many companies there are.
const SPEED = 30;

/**
 * Two slowly scrolling rows of company logos from Sanity ("Companies" in Studio), the top row
 * moving right to left and the second left to right, with the edges faded so logos fade in on one
 * side and out on the other. The logos alternate between the rows (first, third, fifth… on top);
 * a single company gets one row. Pointing at either row slows both to a stop. Renders nothing
 * until there are logos.
 */
export default function CompanyCarousel() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const tracks = useRef<(HTMLDivElement | null)[]>([]);
  const pause = useEasedPause(() =>
    tracks.current.flatMap((track) => track?.getAnimations?.()[0] ?? []),
  );

  useEffect(() => {
    let cancelled = false;
    fetch("/api/companies?limit=50")
      .then((res) => (res.ok ? res.json() : { docs: [] }))
      .then((data: { docs?: Company[] }) => {
        if (!cancelled) setCompanies(data.docs ?? []);
      })
      .catch((err) => console.error("Error fetching companies:", err));
    return () => {
      cancelled = true;
    };
  }, []);

  if (companies.length === 0) return null;
  const rows =
    companies.length > 1
      ? [companies.filter((_, i) => i % 2 === 0), companies.filter((_, i) => i % 2 === 1)]
      : [companies];

  return (
    // Slows to a stop while pointed at or tabbed into, so a logo can be clicked.
    <section aria-label="Companies we've worked with" className="company-strip my-2 md:my-4" {...pause}>
      {rows.map((row, r) => (
        <CompanyRow
          key={r}
          companies={row}
          reverse={r === 1}
          trackRef={(el) => {
            tracks.current[r] = el;
          }}
        />
      ))}
    </section>
  );
}

/**
 * One row. The track holds two identical halves and slides by exactly one half, then loops, so
 * the seam is invisible (`reverse` runs it the other way, left to right). Each half repeats the
 * logos as often as needed to be at least as wide as the row, so a short list never leaves a gap.
 */
function CompanyRow({
  companies,
  reverse,
  trackRef,
}: {
  companies: Company[];
  reverse: boolean;
  trackRef: (el: HTMLDivElement | null) => void;
}) {
  const [repeat, setRepeat] = useState(1);
  const [duration, setDuration] = useState(0);
  const rowRef = useRef<HTMLDivElement>(null);
  const setRef = useRef<HTMLUListElement>(null);

  // Size the halves to the row and set the duration from their width (constant speed).
  useLayoutEffect(() => {
    const row = rowRef.current;
    const set = setRef.current;
    if (!row || !set) return;
    const measure = () => {
      const setWidth = set.offsetWidth;
      if (!setWidth) return;
      const copies = Math.max(1, Math.ceil(row.offsetWidth / setWidth));
      setRepeat(copies);
      setDuration((setWidth * copies) / SPEED);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    observer.observe(set);
    return () => observer.disconnect();
  }, [companies]);

  return (
    <div ref={rowRef} className="company-row">
      <div
        ref={trackRef}
        className="company-track"
        data-reverse={reverse || undefined}
        style={{ ["--company-duration" as string]: `${duration}s` }}
      >
        {/* Two halves of `repeat` sets each. Only the first set is read by screen readers and
            reachable by keyboard; the rest are visual copies for the loop. */}
        <CompanySet ref={setRef} companies={companies} clone={false} />
        {Array.from({ length: repeat * 2 - 1 }, (_, i) => (
          <CompanySet key={i} companies={companies} clone />
        ))}
      </div>
    </div>
  );
}

function CompanySet({
  companies,
  clone,
  ref,
}: {
  companies: Company[];
  clone: boolean;
  ref?: React.Ref<HTMLUListElement>;
}) {
  // A placeholder behind each logo until it has loaded.
  const { loaded, markLoaded } = useLoaded();
  return (
    <ul ref={ref} className="company-set" aria-hidden={clone || undefined} data-clone={clone || undefined}>
      {companies.map((company) => {
        const logo = (
          <span className="img-skeleton relative block rounded-md" data-loaded={loaded(company.url) || undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element -- logos of unknown aspect, sized by height in CSS */}
            <img
              src={sanityImageUrl(company.url, Math.round((LOGO_HEIGHT * 2 * company.width) / (company.height || 1)), 90)}
              alt={clone ? "" : company.name}
              width={company.width}
              height={company.height}
              loading="lazy"
              draggable={false}
              crossOrigin="anonymous"
              className="company-logo media-fade relative"
              data-loaded={loaded(company.url) || undefined}
              onLoad={() => markLoaded(company.url)}
              onError={() => markLoaded(company.url)}
            />
          </span>
        );
        return (
          <li key={company.id} className="company-item">
            {company.website ? (
              <a
                href={company.website}
                target="_blank"
                rel="noopener noreferrer"
                tabIndex={clone ? -1 : undefined}
                aria-label={clone ? undefined : `${company.name} (opens in a new tab)`}
              >
                {logo}
              </a>
            ) : (
              logo
            )}
          </li>
        );
      })}
    </ul>
  );
}
