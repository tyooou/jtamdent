import { NextRequest, NextResponse } from "next/server";
import { readClient } from "@/sanity/lib/client";
import { recentWorksQuery } from "@/sanity/lib/queries";
import { parsePagination } from "@/lib/pagination";
import { cachedJson } from "@/lib/http";

type RecentWork = {
  id: string;
  title: string;
  description: string;
  url: string;
  mimeType: string;
  filename: string | null;
};

export async function GET(request: NextRequest) {
  try {
    const { limit } = parsePagination(request.nextUrl.searchParams, { defaultLimit: 10, maxLimit: 50 });
    const docs = await readClient.fetch<RecentWork[]>(recentWorksQuery, { limit });
    return cachedJson({ docs });
  } catch (err) {
    console.error("GET /api/recent-works error", err);
    return NextResponse.json({ message: "Failed to load recent works" }, { status: 500 });
  }
}
