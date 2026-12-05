import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { emailDocumentId } from "@/lib/email";
import { migrate, storageKey, type Row, type Source, type Storage } from "../../scripts/payload-migration";
import { sanity } from "../helpers/mocks";

vi.mock("@/sanity/lib/client", async () => {
  const { sanity } = await import("../helpers/mocks");
  return { readClient: sanity.client, writeClient: sanity.client };
});

import { GET as getAbout } from "@/app/api/about/route";
import { GET as getLandingVideos } from "@/app/api/landing-videos/route";
import { GET as getMetrics } from "@/app/api/metrics/route";
import { GET as getPhotos } from "@/app/api/photos/route";
import { GET as getProfile } from "@/app/api/profile/route";
import { GET as getRecentWorks } from "@/app/api/recent-works/route";
import { GET as getVideos } from "@/app/api/videos/route";

const day = (n: number) => new Date(`2025-03-${String(n).padStart(2, "0")}T10:00:00Z`);

// Rows shaped like Payload's Postgres adapter output (snake_case columns, Date timestamps).
function payloadTables(): Record<string, Row[]> {
  return {
    photos: [
      { id: 1, title: "Smile makeover", description: null, category: "commercial", filename: "smile.jpg", mime_type: "image/jpeg", width: 4000, height: 3000, created_at: day(1), updated_at: day(1) },
      { id: 2, title: "Aligner kit", description: "Product shot", category: "product", filename: "aligner.jpg", mime_type: "image/jpeg", width: 2000, height: 2000, created_at: day(2), updated_at: day(2) },
    ],
    videos: [
      { id: 1, title: "Clinic tour", description: null, category: "promotional", vimeo_url: "https://vimeo.com/111", aspect_ratio: "16:9", created_at: day(1), updated_at: day(1) },
      { id: 2, title: "Interview", description: null, category: "interview", vimeo_url: "https://vimeo.com/222", aspect_ratio: null, created_at: day(2), updated_at: day(2) },
    ],
    recent_works: [
      { id: 1, title: "Veneers case", description: "Before & after", filename: "veneers.jpg", mime_type: "image/jpeg", created_at: day(1), updated_at: day(1) },
      { id: 2, title: "Launch film", description: "Promo", filename: "launch.mp4", prefix: "media/", mime_type: "video/mp4", created_at: day(3), updated_at: day(3) },
    ],
    landing_videos: [
      { id: 1, label: "Hero desktop", type: "desktop", filename: "hero-desktop.mp4", mime_type: "video/mp4", created_at: day(1), updated_at: day(1) },
      { id: 2, label: "Hero mobile", type: "mobile", filename: "hero-mobile.mp4", mime_type: "video/mp4", created_at: day(1), updated_at: day(1) },
    ],
    metrics: [
      { id: 1, title: "Projects completed", description: "Projects", number: "25", is_plused: false, order: 1, created_at: day(1), updated_at: day(1) },
      { id: 2, title: "Hours of content", description: "Hours", number: 300, is_plused: true, order: 0, created_at: day(2), updated_at: day(2) },
    ],
    about: [
      { id: 1, heading: "Old heading", content: "Old", created_at: day(1), updated_at: day(1) },
      { id: 2, heading: "Hey, I'm Jaidyn.", content: "Current copy", created_at: day(2), updated_at: day(9) },
    ],
    profile: [{ id: 1, alt: "Jaidyn Tam", filename: "portrait.jpg", mime_type: "image/jpeg", created_at: day(1), updated_at: day(1) }],
    emails: [
      { id: 1, email: "Dr.Lee@Clinic.com", created_at: day(1), updated_at: day(1) },
      { id: 2, email: "dr.lee@clinic.com", created_at: day(2), updated_at: day(2) },
      { id: 3, email: "nurse@clinic.com", created_at: day(3), updated_at: day(3) },
    ],
    unsubscribe: [{ id: 1, email: "gone@clinic.com", reason: "Retired", created_at: day(4), updated_at: day(4) }],
  };
}

const DIMENSIONS: Record<string, { width: number; height: number }> = {
  "smile.jpg": { width: 4000, height: 3000 },
  "aligner.jpg": { width: 2000, height: 2000 },
  "portrait.jpg": { width: 800, height: 800 },
};

function fakeSource(tables: Record<string, Row[]>): Source {
  return {
    tableExists: async (t) => t in tables,
    rows: async (t) => tables[t].map((r) => ({ ...r })),
  };
}

function fakeStorage(keys: string[]) {
  const files = new Map(keys.map((k) => [k, Buffer.from(`bytes of ${k}`)]));
  const downloads: string[] = [];
  const storage: Storage = {
    exists: async (k) => files.has(k),
    download: async (k) => {
      downloads.push(k);
      const f = files.get(k);
      if (!f) throw new Error(`NoSuchKey: ${k}`);
      return f;
    },
  };
  return { storage, downloads };
}

const ALL_FILES = ["smile.jpg", "aligner.jpg", "veneers.jpg", "media/launch.mp4", "hero-desktop.mp4", "hero-mobile.mp4", "portrait.jpg"];

let tables: Record<string, Row[]>;
const target = () => sanity.client as never;

beforeEach(() => {
  tables = payloadTables();
  sanity.reset([]);
  // Swap in dimension lookups for uploaded images.
  const upload = sanity.client.assets.upload;
  vi.spyOn(sanity.client.assets, "upload").mockImplementation(async (kind, body, opts) => {
    const asset = await upload(kind, body, opts);
    if (kind === "image" && opts?.filename && DIMENSIONS[opts.filename]) {
      (asset as Record<string, unknown>).metadata = { dimensions: DIMENSIONS[opts.filename] };
    }
    return asset;
  });
});

describe("storageKey", () => {
  it("uses the filename, prefixed when Payload stored a prefix", () => {
    expect(storageKey({ filename: "a.jpg" })).toBe("a.jpg");
    expect(storageKey({ filename: "a.jpg", prefix: "/media/" })).toBe("media/a.jpg");
    expect(storageKey({})).toBeNull();
  });
});

describe("Payload → Sanity migration", () => {
  it("migrates every collection, and the live API routes serve the result", async () => {
    const { storage } = fakeStorage(ALL_FILES);
    const reports = await migrate({ source: fakeSource(tables), storage, target: target() });

    expect(reports.flatMap((r) => r.failed)).toEqual([]);
    expect(Object.fromEntries(reports.map((r) => [r.table, [r.found, r.created, r.skipped]]))).toEqual({
      photos: [2, 2, 0],
      videos: [2, 2, 0],
      recent_works: [2, 2, 0],
      landing_videos: [2, 2, 0],
      metrics: [2, 2, 0],
      about: [2, 1, 1],
      profile: [1, 1, 0],
      emails: [3, 2, 1], // same address in two letter cases → one subscriber
      unsubscribe: [1, 1, 0],
    });

    const req = (p: string) => new NextRequest(new URL(p, "http://localhost"));

    const photos = await (await getPhotos(req("/api/photos"))).json();
    expect(photos.docs).toEqual([
      { id: "photo-2", title: "Aligner kit", description: "Product shot", category: "product", url: expect.stringMatching(/^https:\/\/cdn\.sanity\.io\/images\//), width: 2000, height: 2000 },
      { id: "photo-1", title: "Smile makeover", description: null, category: "commercial", url: expect.any(String), width: 4000, height: 3000 },
    ]);

    const videos = await (await getVideos(req("/api/videos"))).json();
    expect(videos.docs.map((v: { vimeoUrl: string; aspectRatio: string }) => [v.vimeoUrl, v.aspectRatio])).toEqual([
      ["https://vimeo.com/222", "16:9"],
      ["https://vimeo.com/111", "16:9"],
    ]);

    const works = await (await getRecentWorks(req("/api/recent-works"))).json();
    expect(works.docs.map((w: { title: string; mimeType: string; filename: string }) => [w.title, w.mimeType, w.filename])).toEqual([
      ["Launch film", "video/mp4", "launch.mp4"],
      ["Veneers case", "image/jpeg", "veneers.jpg"],
    ]);

    for (const type of ["desktop", "mobile"]) {
      const landing = await (await getLandingVideos(req(`/api/landing-videos?type=${type}`))).json();
      expect(landing.docs).toEqual([expect.objectContaining({ type, label: `Hero ${type}`, mimeType: "video/mp4", url: expect.stringContaining("cdn.sanity.io/files/") })]);
    }

    const metrics = await (await getMetrics(req("/api/metrics"))).json();
    expect(metrics.docs.map((m: { title: string; number: number; isPlused: boolean }) => [m.title, m.number, m.isPlused])).toEqual([
      ["Hours of content", 300, true],
      ["Projects completed", 25, false],
    ]);

    expect(await (await getAbout()).json()).toEqual({ docs: [{ id: "about", heading: "Hey, I'm Jaidyn.", content: "Current copy" }] });
    expect(await (await getProfile()).json()).toMatchObject({ id: "profile", alt: "Jaidyn Tam", filename: "portrait.jpg" });

    expect(sanity.ofType("subscriber").map((d) => [d._id, d.email]).sort()).toEqual(
      [
        [emailDocumentId("subscriber", "dr.lee@clinic.com"), "dr.lee@clinic.com"],
        [emailDocumentId("subscriber", "nurse@clinic.com"), "nurse@clinic.com"],
      ].sort(),
    );
    expect(sanity.docs.get(emailDocumentId("unsubscribe", "gone@clinic.com"))).toMatchObject({ reason: "Retired" });
  });

  it("keeps the original creation dates", async () => {
    await migrate({ source: fakeSource(tables), storage: fakeStorage(ALL_FILES).storage, target: target() });
    expect(sanity.docs.get("photo-1")?._createdAt).toBe("2025-03-01T10:00:00.000Z");
  });

  it("migrated email records block re-subscribing duplicates and re-unsubscribing", async () => {
    await migrate({ source: fakeSource(tables), storage: fakeStorage(ALL_FILES).storage, target: target() });
    const { POST } = await import("@/app/api/unsubscribe/route");
    const res = await POST(
      new NextRequest("http://localhost/api/unsubscribe", { method: "POST", body: JSON.stringify({ email: "Gone@clinic.com" }) }),
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "This email is already unsubscribed." });
  });

  it("is safe to re-run: existing documents are skipped and files aren't downloaded again", async () => {
    await migrate({ source: fakeSource(tables), storage: fakeStorage(ALL_FILES).storage, target: target() });
    sanity.docs.set("photo-1", { ...sanity.docs.get("photo-1")!, title: "Edited in Studio" });

    const second = fakeStorage(ALL_FILES);
    const reports = await migrate({ source: fakeSource(tables), storage: second.storage, target: target() });

    expect(reports.reduce((n, r) => n + r.created, 0)).toBe(0);
    expect(second.downloads).toEqual([]);
    expect(sanity.docs.get("photo-1")?.title).toBe("Edited in Studio");
  });

  it("replaces existing documents with --overwrite", async () => {
    await migrate({ source: fakeSource(tables), storage: fakeStorage(ALL_FILES).storage, target: target() });
    sanity.docs.set("photo-1", { ...sanity.docs.get("photo-1")!, title: "Edited in Studio" });
    await migrate({ source: fakeSource(tables), storage: fakeStorage(ALL_FILES).storage, target: target() }, { overwrite: true });
    expect(sanity.docs.get("photo-1")?.title).toBe("Smile makeover");
  });

  it("reports rows whose file is missing and carries on with the rest", async () => {
    const { storage } = fakeStorage(ALL_FILES.filter((k) => k !== "smile.jpg"));
    const reports = await migrate({ source: fakeSource(tables), storage, target: target() });
    const photos = reports.find((r) => r.table === "photos")!;
    expect(photos).toMatchObject({ created: 1, failed: [{ row: 1, reason: "NoSuchKey: smile.jpg" }] });
    expect(sanity.docs.has("photo-1")).toBe(false);
    expect(sanity.docs.has("photo-2")).toBe(true);
    expect(sanity.ofType("metric")).toHaveLength(2);
  });

  it("reports rows missing required data", async () => {
    tables.videos.push({ id: 3, title: "No link", vimeo_url: null, created_at: day(5) });
    tables.emails.push({ id: 4, email: null, created_at: day(5) });
    const reports = await migrate({ source: fakeSource(tables), storage: fakeStorage(ALL_FILES).storage, target: target() });
    expect(reports.find((r) => r.table === "videos")!.failed).toEqual([{ row: 3, reason: "missing required data" }]);
    expect(reports.find((r) => r.table === "emails")!.failed).toEqual([{ row: 4, reason: "missing required data" }]);
  });

  it("dry run checks files exist but writes nothing", async () => {
    const { storage, downloads } = fakeStorage(ALL_FILES.filter((k) => k !== "portrait.jpg"));
    const create = vi.spyOn(sanity.client, "createIfNotExists");
    const reports = await migrate({ source: fakeSource(tables), storage, target: target() }, { dryRun: true });

    expect(sanity.docs.size).toBe(0);
    expect(create).not.toHaveBeenCalled();
    expect(sanity.client.assets.upload).not.toHaveBeenCalled();
    expect(downloads).toEqual([]);
    expect(reports.find((r) => r.table === "photos")!.created).toBe(2);
    expect(reports.find((r) => r.table === "profile")!.failed).toEqual([{ row: 1, reason: "file not found in storage: portrait.jpg" }]);
  });

  it("migrates only the requested tables, and tolerates tables that don't exist", async () => {
    delete tables.unsubscribe;
    const reports = await migrate(
      { source: fakeSource(tables), storage: fakeStorage(ALL_FILES).storage, target: target() },
      { only: ["metrics", "unsubscribe"] },
    );
    expect(reports.map((r) => [r.table, r.created, r.missingTable ?? false])).toEqual([
      ["metrics", 2, false],
      ["unsubscribe", 0, true],
    ]);
    expect(sanity.ofType("photo")).toHaveLength(0);
  });
});
