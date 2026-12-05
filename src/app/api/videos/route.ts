import { NextRequest, NextResponse } from "next/server";
import { readClient } from "@/sanity/lib/client";
import { videosPageQuery } from "@/sanity/lib/queries";
import { parsePagination, toPaginatedResponse } from "@/lib/pagination";

type Video = {
  id: string;
  title: string | null;
  description: string | null;
  category: string;
  vimeoUrl: string;
  aspectRatio: "16:9" | "9:16";
};

export async function GET(request: NextRequest) {
  try {
    const pagination = parsePagination(request.nextUrl.searchParams);
    const { docs, totalDocs } = await readClient.fetch<{ docs: Video[]; totalDocs: number }>(videosPageQuery, {
      start: pagination.start,
      end: pagination.end,
    });
    return NextResponse.json(toPaginatedResponse(docs, totalDocs, pagination));
  } catch (err) {
    console.error("GET /api/videos error", err);
    return NextResponse.json({ message: "Failed to load videos" }, { status: 500 });
  }
}
