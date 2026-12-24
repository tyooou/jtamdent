import { NextRequest, NextResponse } from "next/server";
import { readClient } from "@/sanity/lib/client";
import { videosPageQuery } from "@/sanity/lib/queries";
import { parsePagination, toPaginatedResponse } from "@/lib/pagination";
import { cachedJson } from "@/lib/http";
import { vimeoThumbnail } from "@/lib/vimeo";

type Video = {
  id: string;
  title: string | null;
  description: string | null;
  category: string;
  vimeoUrl: string;
  aspectRatio: "16:9" | "9:16";
  thumbnailUrl?: string | null;
};

export async function GET(request: NextRequest) {
  try {
    const pagination = parsePagination(request.nextUrl.searchParams);
    const { docs, totalDocs } = await readClient.fetch<{ docs: Video[]; totalDocs: number }>(videosPageQuery, {
      start: pagination.start,
      end: pagination.end,
    });
    // Thumbnails let the page show a lightweight preview and load the Vimeo player on click.
    const withThumbnails = await Promise.all(
      docs.map(async (doc) => ({ ...doc, thumbnailUrl: await vimeoThumbnail(doc.vimeoUrl) })),
    );
    return cachedJson(toPaginatedResponse(withThumbnails, totalDocs, pagination));
  } catch (err) {
    console.error("GET /api/videos error", err);
    return NextResponse.json({ message: "Failed to load videos" }, { status: 500 });
  }
}
