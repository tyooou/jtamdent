"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { vimeoEmbedUrl } from "@/lib/vimeo";
import { filterByCategory, usePagedMedia } from "../../hooks/usePagedMedia";

type Video = {
  id: string;
  title: string | null;
  description?: string | null;
  category: string;
  vimeoUrl: string;
  aspectRatio?: "16:9" | "9:16";
  thumbnailUrl?: string | null;
};

type VideoGridProps = {
  url: string;
  selectedCategory?: string;
};

export default function VideoGrid({ url, selectedCategory = "All" }: VideoGridProps) {
  const videos = usePagedMedia<Video>(url);
  const filtered = useMemo(() => filterByCategory(videos ?? [], selectedCategory), [videos, selectedCategory]);
  // Each Vimeo player is a heavy iframe, so show a thumbnail and load the player on click.
  const [playing, setPlaying] = useState<Set<string>>(() => new Set());

  return (
    <div className="mt-4 md:mt-6 mb-16">
      {videos === null && <p className="text-center text-gray-500 py-12 md:py-16 text-lg md:text-xl">Loading videos...</p>}
      {videos !== null && filtered.length === 0 && (
        <p className="text-center text-gray-500 py-12 md:py-16 text-lg md:text-xl">No videos found for the selected category.</p>
      )}
      {filtered.length > 0 && (
        <>
          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-6 items-start">
            {filtered.map((vid) => (
              <div
                key={vid.id}
                className="w-full sm:w-auto sm:h-[240px] shrink-0 bg-black rounded-lg overflow-hidden"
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
                  <button
                    type="button"
                    onClick={() => setPlaying((prev) => new Set(prev).add(vid.id))}
                    className="group relative block w-full h-full cursor-pointer"
                    aria-label={`Play ${vid.title || "video"}`}
                  >
                    {vid.thumbnailUrl && (
                      <Image
                        src={vid.thumbnailUrl}
                        alt=""
                        fill
                        unoptimized
                        crossOrigin="anonymous"
                        sizes="(min-width: 640px) 427px, 100vw"
                        className="object-cover"
                      />
                    )}
                    <span className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition-colors">
                      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-black/70 text-white group-hover:scale-110 transition-transform">
                        <svg className="ml-1 h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </span>
                    </span>
                  </button>
                )}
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
