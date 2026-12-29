import { NextRequest, NextResponse } from "next/server";
import { readClient } from "@/sanity/lib/client";
import { teamQuery } from "@/sanity/lib/queries";
import { parsePagination } from "@/lib/pagination";
import { cachedJson } from "@/lib/http";

export type TeamMember = {
  id: string;
  name: string;
  role: string | null;
  bio: string | null;
  linkedin: string | null;
  photoUrl: string;
  // The photo's hotspot (0–1 from the top left), or null when none was set.
  focus: { x: number; y: number } | null;
};

export async function GET(request: NextRequest) {
  try {
    const { limit } = parsePagination(request.nextUrl.searchParams, { defaultLimit: 6, maxLimit: 12 });
    const docs = await readClient.fetch<TeamMember[]>(teamQuery, { limit });
    return cachedJson({ docs });
  } catch (err) {
    console.error("GET /api/team error", err);
    return NextResponse.json({ message: "Failed to load the team" }, { status: 500 });
  }
}
