import { NextRequest, NextResponse } from "next/server";
import { readClient } from "@/sanity/lib/client";
import { faqsQuery } from "@/sanity/lib/queries";
import { parsePagination } from "@/lib/pagination";
import { cachedJson } from "@/lib/http";

export type Faq = { id: string; question: string; answer: string };

export async function GET(request: NextRequest) {
  try {
    const { limit } = parsePagination(request.nextUrl.searchParams, { defaultLimit: 20, maxLimit: 50 });
    const docs = await readClient.fetch<Faq[]>(faqsQuery, { limit });
    return cachedJson({ docs });
  } catch (err) {
    console.error("GET /api/faqs error", err);
    return NextResponse.json({ message: "Failed to load FAQs" }, { status: 500 });
  }
}
