"use client";

import { useMemo, useState, type ComponentPropsWithRef } from "react";
import { RowsPhotoAlbum } from "react-photo-album";
import "react-photo-album/rows.css";
import { sanityImageSrcSet, sanityImageUrl } from "@/lib/sanityImage";
import { filterByCategory, usePagedMedia } from "../../hooks/usePagedMedia";
import { protectImage } from "../../lib/dom";
import Lightbox from "../../components/Lightbox";
import { PhotoGridSkeleton } from "../../components/MediaSkeleton";

type Photo = {
  id: string;
  title: string | null;
  description?: string | null;
  url: string;
  category: string;
  width: number;
  height: number;
};

type PhotoGridProps = {
  url: string;
  selectedCategory?: string;
};

export default function PhotoGrid({ url, selectedCategory = "All" }: PhotoGridProps) {
  const images = usePagedMedia<Photo>(url);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const photos = useMemo(
    () =>
      filterByCategory(images ?? [], selectedCategory).map((img, i) => ({
        // Resized copies; the raw asset URL is the full-size original (often 3–5 MB).
        src: sanityImageUrl(img.url, Math.min(1200, img.width)),
        srcSet: sanityImageSrcSet(img.url, img.width, img.height),
        fullSizeSrc: sanityImageUrl(img.url, Math.min(2400, img.width), 80),
        width: img.width,
        height: img.height,
        // Each photo is a button that opens it full size, so it needs a name for screen readers.
        alt: img.title || img.description || `Dental photograph ${i + 1}`,
        title: img.title || "",
        key: img.id || img.url,
      })),
    [images, selectedCategory],
  );

  const open = openIndex === null ? null : photos[openIndex];

  return (
    <div className="mt-4 md:mt-6 mb-16">
      {images === null && <PhotoGridSkeleton />}
      {images !== null && photos.length === 0 && (
        <p className="text-center text-gray-500 py-12 md:py-16 text-lg md:text-xl">No images found for the selected category.</p>
      )}
      {photos.length > 0 && (
        <>
          <RowsPhotoAlbum
            photos={photos}
            sizes={{ size: "1168px", sizes: [{ viewport: "(max-width: 1200px)", size: "calc(100vw - 32px)" }] }}
            spacing={8}
            onClick={({ index }) => setOpenIndex(index)}
            // Each tile shimmers until its photo has loaded.
            componentsProps={{ button: { className: "media-skeleton" } }}
            render={{ image: (props) => <AlbumImage {...props} /> }}
          />
          <p className="mt-4 text-center text-sm text-gray-500">
            Displaying {photos.length} of {images?.length} images
          </p>
        </>
      )}
      {open && openIndex !== null && (
        <Lightbox
          onClose={() => setOpenIndex(null)}
          onPrev={openIndex > 0 ? () => setOpenIndex(openIndex - 1) : undefined}
          onNext={openIndex < photos.length - 1 ? () => setOpenIndex(openIndex + 1) : undefined}
          title={open.title}
        >
          {/* Natural-size display inside the viewer; next/image would need fixed dimensions. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={open.fullSizeSrc}
            srcSet={open.srcSet?.map((s) => `${s.src} ${s.width}w`).join(", ")}
            sizes="90vw"
            alt={open.alt}
            crossOrigin="anonymous"
            className="max-w-[90vw] max-h-[85vh] object-contain select-none"
            {...protectImage}
          />
        </Lightbox>
      )}
    </div>
  );
}

/**
 * A photo in the album. It keeps the album's class (which reserves the tile's aspect ratio before
 * the file arrives) and fades in over the tile's skeleton once loaded.
 */
function AlbumImage({ className, ...props }: ComponentPropsWithRef<"img">) {
  const [loaded, setLoaded] = useState(false);
  return (
    // The album supplies src, srcSet, sizes and alt; next/image can't take its layout props.
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img
      {...props}
      {...protectImage}
      // A photo already in the cache can finish before React attaches onLoad.
      ref={(el) => {
        if (el?.complete && el.naturalWidth > 0) setLoaded(true);
      }}
      onLoad={() => setLoaded(true)}
      // Stop the shimmer on a broken image too; the browser shows the alt text instead.
      onError={() => setLoaded(true)}
      data-loaded={loaded || undefined}
      crossOrigin="anonymous"
      className={`${className ?? ""} media-fade select-none`}
    />
  );
}
