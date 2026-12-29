import { NextRequest, NextResponse } from "next/server";
import { readClient } from "@/sanity/lib/client";
import { servicesQuery } from "@/sanity/lib/queries";
import { parsePagination } from "@/lib/pagination";
import { cachedJson } from "@/lib/http";

export type Service = {
  id: string;
  title: string;
  description: string | null;
  url: string;
  width: number;
  height: number;
  // The image's hotspot (0–1 from the top left), or null when none was set.
  focus: { x: number; y: number } | null;
  // Shown over the photo.
  caption: string | null;
};

export async function GET(request: NextRequest) {
  try {
    const { limit } = parsePagination(request.nextUrl.searchParams, { defaultLimit: 12, maxLimit: 24 });
    const docs = await readClient.fetch<Service[]>(servicesQuery, { limit });
    return cachedJson({ docs });
  } catch (err) {
    console.error("GET /api/services error", err);
    return NextResponse.json({ message: "Failed to load services" }, { status: 500 });
  }
}
