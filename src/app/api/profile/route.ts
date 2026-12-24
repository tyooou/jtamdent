import { NextResponse } from "next/server";
import { readClient } from "@/sanity/lib/client";
import { profileQuery } from "@/sanity/lib/queries";
import { cachedJson } from "@/lib/http";

type Profile = { id: string; alt: string | null; filename: string | null; url: string };

export async function GET() {
  try {
    const doc = await readClient.fetch<Profile | null>(profileQuery);

    if (!doc) {
      return NextResponse.json({ message: "Profile image not found" }, { status: 404 });
    }

    return cachedJson({
      id: doc.id,
      alt: doc.alt || "profile image",
      filename: doc.filename || null,
      url: doc.url,
    });
  } catch (err) {
    console.error("GET /api/profile error", err);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
