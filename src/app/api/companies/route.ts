import { NextRequest, NextResponse } from "next/server";
import { readClient } from "@/sanity/lib/client";
import { companiesQuery } from "@/sanity/lib/queries";
import { parsePagination } from "@/lib/pagination";
import { cachedJson } from "@/lib/http";

export type Company = {
  id: string;
  name: string;
  website: string | null;
  url: string;
  width: number;
  height: number;
};

export async function GET(request: NextRequest) {
  try {
    const { limit } = parsePagination(request.nextUrl.searchParams, { defaultLimit: 50, maxLimit: 100 });
    const docs = await readClient.fetch<Company[]>(companiesQuery, { limit });
    return cachedJson({ docs });
  } catch (err) {
    console.error("GET /api/companies error", err);
    return NextResponse.json({ message: "Failed to load companies" }, { status: 500 });
  }
}
