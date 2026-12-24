import { NextRequest, NextResponse } from "next/server";
import { readClient } from "@/sanity/lib/client";
import { photosPageQuery } from "@/sanity/lib/queries";
import { parsePagination, toPaginatedResponse } from "@/lib/pagination";
import { cachedJson } from "@/lib/http";

type Photo = {
  id: string;
  title: string | null;
  description: string | null;
  category: string;
  url: string;
  width: number;
  height: number;
};

export async function GET(request: NextRequest) {
  try {
    const pagination = parsePagination(request.nextUrl.searchParams);
    const { docs, totalDocs } = await readClient.fetch<{ docs: Photo[]; totalDocs: number }>(photosPageQuery, {
      start: pagination.start,
      end: pagination.end,
    });
    return cachedJson(toPaginatedResponse(docs, totalDocs, pagination));
  } catch (err) {
    console.error("GET /api/photos error", err);
    return NextResponse.json({ message: "Failed to load photos" }, { status: 500 });
  }
}
