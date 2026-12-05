import { NextResponse } from "next/server";
import { readClient } from "@/sanity/lib/client";
import { aboutQuery } from "@/sanity/lib/queries";

type About = { id: string; heading: string; content: string };

export async function GET() {
  try {
    const doc = await readClient.fetch<About | null>(aboutQuery);
    return NextResponse.json({ docs: doc ? [doc] : [] });
  } catch (err) {
    console.error("GET /api/about error", err);
    return NextResponse.json({ message: "Failed to load about content" }, { status: 500 });
  }
}
