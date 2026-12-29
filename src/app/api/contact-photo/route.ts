import { NextResponse } from "next/server";
import { readClient } from "@/sanity/lib/client";
import { contactPhotoQuery } from "@/sanity/lib/queries";
import { cachedJson } from "@/lib/http";

export type ContactPhoto = {
  url: string;
  // The image's hotspot (0–1 from the top left), or null when none was set.
  focus: { x: number; y: number } | null;
};

/** The photo beside the contact form: `{ photo }`, null when there's no photo at all. */
export async function GET() {
  try {
    const photo = await readClient.fetch<ContactPhoto | null>(contactPhotoQuery);
    return cachedJson({ photo: photo ?? null });
  } catch (err) {
    console.error("GET /api/contact-photo error", err);
    return NextResponse.json({ message: "Failed to load the contact photo" }, { status: 500 });
  }
}
