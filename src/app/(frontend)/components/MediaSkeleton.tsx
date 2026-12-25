// Placeholders shown while a media list loads, shaped like the grids they stand in for so the page
// doesn't jump when the real items arrive. The shimmer is the `.media-skeleton` class (globals.css).

// Aspect ratios (width / height) for three rows of the photo album. Tiles in a row grow in
// proportion to their ratio, so every tile in a row ends up the same height, like the real layout.
const PHOTO_ROWS = [
  [1.5, 0.67, 1.5, 1.33],
  [0.75, 1.5, 1.5],
  [1.33, 1.33, 0.67, 1.5],
];

export function PhotoGridSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-2">
      <span className="sr-only">Loading images…</span>
      {PHOTO_ROWS.map((row, r) => (
        <div key={r} className="flex gap-2" aria-hidden="true">
          {row.map((ratio, i) => (
            <div
              key={i}
              // Two tiles per row on phones, where the real album fits about that many.
              className={`media-skeleton min-w-0 ${i >= 2 ? "hidden sm:block" : ""}`}
              style={{ flex: `${ratio} 1 0`, aspectRatio: ratio }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function VideoGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div role="status" className="flex flex-col sm:flex-row sm:flex-wrap gap-6 items-start">
      <span className="sr-only">Loading videos…</span>
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="media-skeleton w-full sm:w-auto sm:h-[240px] shrink-0 aspect-video rounded-lg"
        />
      ))}
    </div>
  );
}
