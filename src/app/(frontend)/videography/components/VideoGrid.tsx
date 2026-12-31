"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { vimeoEmbedUrl } from "@/lib/vimeo";
import { filterByCategory, usePagedMedia } from "../../hooks/usePagedMedia";
import { VideoGridSkeleton } from "../../components/MediaSkeleton";

type Video = {
  id: string;
  title: string | null;
  description?: string | null;
  category: string;
  vimeoUrl: string;
  aspectRatio?: "16:9" | "9:16";
  thumbnailUrl?: string | null;
};

// A block is one column of a row: a portrait video, or two landscape videos stacked, which are
// as tall as one portrait. A landscape with no partner is a block of its own.
type Block = { key: string; videos: Video[]; aspect: number };

const PORTRAIT = 9 / 16;
const LANDSCAPE = 16 / 9;

/**
 * Groups the videos into blocks, in order: each portrait is a block, and landscapes are paired up
 * as they come (a landscape waits for the next one, so portraits can come between a pair). A
 * last landscape without a partner gets a block to itself.
 */
function toBlocks(videos: Video[]): Block[] {
  const blocks: Block[] = [];
  let waiting: Video | null = null;
  for (const video of videos) {
    if (video.aspectRatio === "9:16") blocks.push({ key: video.id, videos: [video], aspect: PORTRAIT });
    else if (waiting) {
      blocks.push({ key: `${waiting.id}+${video.id}`, videos: [waiting, video], aspect: LANDSCAPE / 2 });
      waiting = null;
    } else waiting = video;
  }
  if (waiting) blocks.push({ key: waiting.id, videos: [waiting], aspect: LANDSCAPE });
  return blocks;
}

type VideoGridProps = {
  url: string;
  selectedCategory?: string;
};

export default function VideoGrid({ url, selectedCategory = "All" }: VideoGridProps) {
  const videos = usePagedMedia<Video>(url);
  const filtered = useMemo(() => filterByCategory(videos ?? [], selectedCategory), [videos, selectedCategory]);
  const blocks = useMemo(() => toBlocks(filtered), [filtered]);
  // Each Vimeo player is a heavy iframe, so show a thumbnail and load the player on click.
  const [playing, setPlaying] = useState<Set<string>>(() => new Set());

  return (
    <div className="mt-4 md:mt-6 mb-16">
      {videos === null && <VideoGridSkeleton />}
      {videos !== null && filtered.length === 0 && (
        <p className="text-center text-gray-500 py-12 md:py-16 text-lg md:text-xl">No videos found for the selected category.</p>
      )}
      {filtered.length > 0 && (
        <>
          {/* Rows of equal-height blocks that fill the width (.video-rows in globals.css); on
              phones, one video under another. */}
          <div className="video-rows">
            {blocks.map((block) => (
              <div key={block.key} className="video-block" style={{ ["--block-aspect" as string]: block.aspect, ["--block-gaps" as string]: block.videos.length - 1 }}>
                {block.videos.map((vid) => (
                  <div
                    key={vid.id}
                    // Black behind the player while it loads; the thumbnail has its own placeholder.
                    className={`video-cell rounded-lg overflow-hidden ${playing.has(vid.id) ? "bg-black" : ""}`}
                    style={{ aspectRatio: vid.aspectRatio === "9:16" ? "9 / 16" : "16 / 9" }}
                  >
                    {playing.has(vid.id) ? (
                      <iframe
                        src={vimeoEmbedUrl(vid.vimeoUrl, { autoplay: true })}
                        allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                        className="w-full h-full border-0"
                        title={vid.title || "Vimeo video"}
                      />
                    ) : (
                      <VideoThumbnail
                        title={vid.title}
                        thumbnailUrl={vid.thumbnailUrl}
                        onPlay={() => setPlaying((prev) => new Set(prev).add(vid.id))}
                      />
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
          <p className="mt-4 text-center text-sm text-gray-500">
            Displaying {filtered.length} of {videos?.length} videos
          </p>
        </>
      )}
    </div>
  );
}

/** The play button over a video's thumbnail. It shimmers until the thumbnail has loaded. */
function VideoThumbnail({
  title,
  thumbnailUrl,
  onPlay,
}: {
  title: string | null;
  thumbnailUrl?: string | null;
  onPlay: () => void;
}) {
  const [loaded, setLoaded] = useState(false);
  return (
    <button
      type="button"
      onClick={onPlay}
      // No thumbnail (the Vimeo lookup failed): nothing to wait for, so plain black.
      className={`group relative block w-full h-full cursor-pointer ${thumbnailUrl ? "media-skeleton" : "bg-black"}`}
      aria-label={`Play ${title || "video"}`}
    >
      {thumbnailUrl && (
        <Image
          src={thumbnailUrl}
          alt=""
          fill
          unoptimized
          crossOrigin="anonymous"
          sizes="(min-width: 640px) 427px, 100vw"
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          data-loaded={loaded || undefined}
          className="object-cover media-fade"
        />
      )}
      <span className="absolute inset-0 z-[2] flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition-colors">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-black/70 text-white group-hover:scale-110 transition-transform">
          <svg className="ml-1 h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M8 5v14l11-7z" />
          </svg>
        </span>
      </span>
    </button>
  );
}
