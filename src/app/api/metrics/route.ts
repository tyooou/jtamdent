import { NextRequest, NextResponse } from "next/server";
import { readClient } from "@/sanity/lib/client";
import { metricsQuery } from "@/sanity/lib/queries";
import { parsePagination } from "@/lib/pagination";
import { cachedJson } from "@/lib/http";

type Metric = {
  id: string;
  title: string;
  description: string;
  number: number;
  isPlused: boolean;
  order: number;
};

export async function GET(request: NextRequest) {
  try {
    const { limit } = parsePagination(request.nextUrl.searchParams, { defaultLimit: 10, maxLimit: 50 });
    const docs = await readClient.fetch<Metric[]>(metricsQuery, { limit });
    return cachedJson({ docs });
  } catch (err) {
    console.error("GET /api/metrics error", err);
    return NextResponse.json({ message: "Failed to load metrics" }, { status: 500 });
  }
}
