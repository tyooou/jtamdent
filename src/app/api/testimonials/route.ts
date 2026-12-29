import { NextRequest, NextResponse } from "next/server";
import { readClient } from "@/sanity/lib/client";
import { testimonialsQuery } from "@/sanity/lib/queries";
import { parsePagination } from "@/lib/pagination";
import { cachedJson } from "@/lib/http";

export type Testimonial = {
  id: string;
  name: string;
  role: string | null;
  linkedin: string | null;
  quote: string;
  photoUrl: string | null;
  // The background photo, and its hotspot (0–1 from the top left).
  imageUrl: string | null;
  imageFocus: { x: number; y: number } | null;
};

export async function GET(request: NextRequest) {
  try {
    const { limit } = parsePagination(request.nextUrl.searchParams, { defaultLimit: 20, maxLimit: 50 });
    const docs = await readClient.fetch<Testimonial[]>(testimonialsQuery, { limit });
    return cachedJson({ docs });
  } catch (err) {
    console.error("GET /api/testimonials error", err);
    return NextResponse.json({ message: "Failed to load testimonials" }, { status: 500 });
  }
}
