import { NextRequest, NextResponse } from "next/server";
import { readClient } from "@/sanity/lib/client";
import { landingVideosQuery } from "@/sanity/lib/queries";
import { cachedJson } from "@/lib/http";

const VIDEO_TYPES = ["desktop", "mobile"] as const;
type VideoType = (typeof VIDEO_TYPES)[number];

type LandingVideo = { id: string; label: string; type: VideoType; url: string; mimeType: string };

export async function GET(request: NextRequest) {
  const type = request.nextUrl.searchParams.get("type") ?? "desktop";
  if (!VIDEO_TYPES.includes(type as VideoType)) {
    return NextResponse.json({ message: `type must be one of: ${VIDEO_TYPES.join(", ")}` }, { status: 400 });
  }

  try {
    const docs = await readClient.fetch<LandingVideo[]>(landingVideosQuery, { type });
    return cachedJson({ docs });
  } catch (err) {
    console.error("GET /api/landing-videos error", err);
    return NextResponse.json({ message: "Failed to load landing videos" }, { status: 500 });
  }
}
