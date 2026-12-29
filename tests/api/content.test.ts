import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildDataset } from "../helpers/fixtures";
import { sanity } from "../helpers/mocks";

vi.mock("@/sanity/lib/client", async () => {
  const { sanity } = await import("../helpers/mocks");
  return { readClient: sanity.client, writeClient: sanity.client };
});

import { GET as getAbout } from "@/app/api/about/route";
import { GET as getLandingVideos } from "@/app/api/landing-videos/route";
import { GET as getMetrics } from "@/app/api/metrics/route";
import { GET as getCompanies } from "@/app/api/companies/route";
import { GET as getTestimonials } from "@/app/api/testimonials/route";
import { GET as getTeam } from "@/app/api/team/route";
import { GET as getFaqs } from "@/app/api/faqs/route";
import { GET as getContactPhoto } from "@/app/api/contact-photo/route";
import { GET as getServices } from "@/app/api/services/route";
import { GET as getPhotos } from "@/app/api/photos/route";
import { GET as getProfile } from "@/app/api/profile/route";
import { GET as getRecentWorks } from "@/app/api/recent-works/route";
import { GET as getVideos } from "@/app/api/videos/route";

const req = (path: string) => new NextRequest(new URL(path, "http://localhost"));

// Stands in for Vimeo's oEmbed API so tests never reach the network.
const oembed = vi.fn(async (input: RequestInfo | URL) => {
  const id = new URL(String(input)).searchParams.get("url")?.split("/").pop();
  if (id === "333") return new Response("Not found", { status: 404 });
  return Response.json({ thumbnail_url: `https://i.vimeocdn.com/video/${id}_640.jpg` });
});

beforeEach(() => {
  sanity.reset(buildDataset() as never);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(globalThis, "fetch").mockImplementation(oembed as typeof fetch);
});

describe("caching", () => {
  it("lets the CDN cache successful public reads", async () => {
    for (const res of [
      await getPhotos(req("/api/photos")),
      await getVideos(req("/api/videos")),
      await getAbout(),
      await getProfile(),
      await getMetrics(req("/api/metrics")),
      await getCompanies(req("/api/companies")),
      await getTestimonials(req("/api/testimonials")),
      await getTeam(req("/api/team")),
      await getFaqs(req("/api/faqs")),
      await getContactPhoto(),
      await getServices(req("/api/services")),
      await getRecentWorks(req("/api/recent-works")),
      await getLandingVideos(req("/api/landing-videos?type=desktop")),
    ]) {
      expect(res.status).toBe(200);
      expect(res.headers.get("cache-control")).toBe("public, s-maxage=60, stale-while-revalidate=600");
    }
  });

  it("never caches errors", async () => {
    vi.spyOn(sanity.client, "fetch").mockRejectedValueOnce(new Error("down"));
    const res = await getPhotos(req("/api/photos"));
    expect(res.status).toBe(500);
    expect(res.headers.get("cache-control") ?? "").not.toContain("s-maxage");
  });
});

describe("GET /api/photos", () => {
  it("returns the first page with pagination metadata", async () => {
    const res = await getPhotos(req("/api/photos"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ totalDocs: 12, limit: 10, page: 1, totalPages: 2, hasNextPage: true, nextPage: 2 });
    expect(body.docs).toHaveLength(10);
    expect(body.docs[0]).toEqual(expect.objectContaining({ id: "photo-12", width: 1011, height: 800, url: expect.stringContaining("cdn.sanity.io") }));
  });

  it("returns later pages", async () => {
    const body = await (await getPhotos(req("/api/photos?page=2"))).json();
    expect(body).toMatchObject({ page: 2, hasNextPage: false, hasPrevPage: true });
    expect(body.docs.map((d: { id: string }) => d.id)).toEqual(["photo-2", "photo-1"]);
  });

  it("returns everything in one page when the limit allows", async () => {
    const body = await (await getPhotos(req("/api/photos?limit=50"))).json();
    expect(body.docs).toHaveLength(12);
    expect(body.hasNextPage).toBe(false);
  });

  it("returns 500 when Sanity fails", async () => {
    vi.spyOn(sanity.client, "fetch").mockRejectedValueOnce(new Error("network down"));
    const res = await getPhotos(req("/api/photos"));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ message: "Failed to load photos" });
  });
});

describe("GET /api/videos", () => {
  it("returns videos with pagination metadata", async () => {
    const body = await (await getVideos(req("/api/videos?page=1&limit=2"))).json();
    expect(body).toMatchObject({ totalDocs: 3, totalPages: 2, hasNextPage: true });
    expect(body.docs.map((d: { id: string }) => d.id)).toEqual(["video-3", "video-2"]);
  });

  it("adds Vimeo thumbnails, or null when Vimeo has none", async () => {
    const body = await (await getVideos(req("/api/videos"))).json();
    const thumbs = Object.fromEntries(body.docs.map((d: { id: string; thumbnailUrl: string | null }) => [d.id, d.thumbnailUrl]));
    expect(thumbs).toEqual({
      "video-3": null,
      "video-2": "https://i.vimeocdn.com/video/222_640.jpg",
      "video-1": "https://i.vimeocdn.com/video/111_640.jpg",
    });
  });

  it("still returns videos when Vimeo is unreachable", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
    const res = await getVideos(req("/api/videos"));
    expect(res.status).toBe(200);
    expect((await res.json()).docs.every((d: { thumbnailUrl: unknown }) => d.thumbnailUrl === null)).toBe(true);
  });

  it("returns 500 when Sanity fails", async () => {
    vi.spyOn(sanity.client, "fetch").mockRejectedValueOnce(new Error("boom"));
    expect((await getVideos(req("/api/videos"))).status).toBe(500);
  });
});

describe("GET /api/about", () => {
  it("wraps the singleton in docs", async () => {
    expect(await (await getAbout()).json()).toEqual({ docs: [{ id: "about", heading: "Hello from Sanity", content: "Line one.\n\nLine two." }] });
  });

  it("returns empty docs when nothing is published", async () => {
    sanity.reset([]);
    expect(await (await getAbout()).json()).toEqual({ docs: [] });
  });
});

describe("GET /api/profile", () => {
  it("returns the profile image", async () => {
    const res = await getProfile();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      id: "profile",
      alt: "Jaidyn portrait",
      filename: "portrait.jpg",
      url: "https://cdn.sanity.io/images/test/production/portrait-600x600.jpg",
    });
  });

  it("returns 404 when no profile exists", async () => {
    sanity.reset([]);
    const res = await getProfile();
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ message: "Profile image not found" });
  });

  it("returns 500 when Sanity fails", async () => {
    vi.spyOn(sanity.client, "fetch").mockRejectedValueOnce(new Error("boom"));
    expect((await getProfile()).status).toBe(500);
  });
});

describe("GET /api/landing-videos", () => {
  it.each(["desktop", "mobile"])("returns the %s video", async (type) => {
    const body = await (await getLandingVideos(req(`/api/landing-videos?type=${type}`))).json();
    expect(body.docs).toHaveLength(1);
    expect(body.docs[0]).toMatchObject({ type, url: `https://cdn.sanity.io/files/test/production/${type}.mp4` });
  });

  it("defaults to desktop", async () => {
    const body = await (await getLandingVideos(req("/api/landing-videos"))).json();
    expect(body.docs[0].type).toBe("desktop");
  });

  it("rejects unknown types without querying Sanity", async () => {
    const fetchSpy = vi.spyOn(sanity.client, "fetch");
    const res = await getLandingVideos(req("/api/landing-videos?type=tablet"));
    expect(res.status).toBe(400);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("GET /api/recent-works", () => {
  it("returns newest first, respecting limit", async () => {
    const all = await (await getRecentWorks(req("/api/recent-works?limit=10&sort=-createdAt"))).json();
    expect(all.docs.map((d: { title: string }) => d.title)).toEqual(["Newer video work", "Older image work"]);
    const one = await (await getRecentWorks(req("/api/recent-works?limit=1"))).json();
    expect(one.docs).toHaveLength(1);
  });
});

describe("GET /api/companies", () => {
  it("returns companies with a logo, in display order, respecting limit", async () => {
    const body = await (await getCompanies(req("/api/companies?limit=50"))).json();
    expect(body.docs.map((d: { name: string }) => d.name)).toEqual(["Acme Orthodontics", "Beta Dental"]);
    expect((await (await getCompanies(req("/api/companies?limit=1"))).json()).docs).toHaveLength(1);
  });

  it("returns empty docs when none exist, so the carousel renders nothing", async () => {
    sanity.reset([]);
    expect(await (await getCompanies(req("/api/companies"))).json()).toEqual({ docs: [] });
  });
});

describe("GET /api/testimonials", () => {
  it("returns testimonials with a quote, in display order, respecting limit", async () => {
    const body = await (await getTestimonials(req("/api/testimonials?limit=20"))).json();
    expect(body.docs.map((d: { name: string }) => d.name)).toEqual(["Dr Ava Chen", "Dr Ben Lee"]);
    expect((await (await getTestimonials(req("/api/testimonials?limit=1"))).json()).docs).toHaveLength(1);
  });

  it("returns empty docs when none exist, so the section renders nothing", async () => {
    sanity.reset([]);
    expect(await (await getTestimonials(req("/api/testimonials"))).json()).toEqual({ docs: [] });
  });
});

describe("GET /api/metrics", () => {
  it("returns metrics in display order", async () => {
    const body = await (await getMetrics(req("/api/metrics?limit=10&sort=order"))).json();
    expect(body.docs.map((d: { order: number }) => d.order)).toEqual([0, 1, 2]);
  });

  it("returns empty docs when none exist, so the component keeps its defaults", async () => {
    sanity.reset([]);
    expect(await (await getMetrics(req("/api/metrics"))).json()).toEqual({ docs: [] });
  });
});
