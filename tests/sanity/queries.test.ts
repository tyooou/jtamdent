import { beforeEach, describe, expect, it } from "vitest";
import * as q from "@/sanity/lib/queries";
import { buildDataset } from "../helpers/fixtures";
import { createFakeSanity } from "../helpers/fakeSanity";

const sanity = createFakeSanity();
beforeEach(() => sanity.reset(buildDataset() as never));

describe("GROQ queries", () => {
  it("photos: newest first, paginated, with asset URL and dimensions; skips drafts and photos without images", async () => {
    const page1 = await sanity.client.fetch<{ docs: Record<string, unknown>[]; totalDocs: number }>(q.photosPageQuery, { start: 0, end: 5 });
    expect(page1.totalDocs).toBe(12);
    expect(page1.docs.map((d) => d.id)).toEqual(["photo-12", "photo-11", "photo-10", "photo-9", "photo-8"]);
    expect(page1.docs[0]).toEqual({
      id: "photo-12",
      title: "Photo 12",
      description: null,
      category: "product",
      url: "https://cdn.sanity.io/images/test/production/photo12-1011x800.jpg",
      width: 1011,
      height: 800,
    });

    const page3 = await sanity.client.fetch<{ docs: { id: string; title: string }[] }>(q.photosPageQuery, { start: 10, end: 15 });
    expect(page3.docs.map((d) => d.id)).toEqual(["photo-2", "photo-1"]);
    expect(page3.docs[1].title).toBe("Photo 1"); // published version, not the draft
  });

  it("videos: newest first, defaulting the aspect ratio to 16:9", async () => {
    const { docs, totalDocs } = await sanity.client.fetch<{ docs: Record<string, unknown>[]; totalDocs: number }>(q.videosPageQuery, { start: 0, end: 10 });
    expect(totalDocs).toBe(3);
    expect(docs.map((d) => [d.id, d.aspectRatio])).toEqual([
      ["video-3", "16:9"],
      ["video-2", "9:16"],
      ["video-1", "16:9"],
    ]);
    expect(docs[1]).toMatchObject({ title: "Dr interview", category: "interview", vimeoUrl: "https://player.vimeo.com/video/222" });
  });

  it("about: returns the singleton, or null when none exists", async () => {
    expect(await sanity.client.fetch(q.aboutQuery)).toEqual({ id: "about", heading: "Hello from Sanity", content: "Line one.\n\nLine two." });
    sanity.reset([]);
    expect(await sanity.client.fetch(q.aboutQuery)).toBeNull();
  });

  it("contact photo: the Contact singleton's photo, else the newest photo", async () => {
    expect(await sanity.client.fetch(q.contactPhotoQuery)).toEqual({ url: "https://cdn.sanity.io/images/test/production/team-800x1000.jpg", focus: { x: 0.5, y: 0.5 } });
    sanity.reset(buildDataset().filter((doc) => doc._id !== "contact") as never);
    const fallback = await sanity.client.fetch<{ url: string }>(q.contactPhotoQuery);
    expect(fallback.url).toMatch(/^https:\/\/cdn\.sanity\.io\/images\/test\/production\/photo\d+-/);
  });

  it("profile: resolves the image asset and alt text", async () => {
    expect(await sanity.client.fetch(q.profileQuery)).toEqual({
      id: "profile",
      alt: "Jaidyn portrait",
      filename: "portrait.jpg",
      url: "https://cdn.sanity.io/images/test/production/portrait-600x600.jpg",
    });
  });

  it.each(["desktop", "mobile"])("landing videos: filters by %s", async (type) => {
    const docs = await sanity.client.fetch<Record<string, unknown>[]>(q.landingVideosQuery, { type });
    expect(docs).toEqual([
      { id: `landing-${type}`, label: `${type[0].toUpperCase()}${type.slice(1)} hero`, type, url: `https://cdn.sanity.io/files/test/production/${type}.mp4`, mimeType: "video/mp4" },
    ]);
  });

  it("recent works: newest first with mime type so the carousel can tell images from videos", async () => {
    const docs = await sanity.client.fetch<Record<string, unknown>[]>(q.recentWorksQuery, { limit: 10 });
    expect(docs.map((d) => [d.title, d.mimeType])).toEqual([
      ["Newer video work", "video/mp4"],
      ["Older image work", "image/jpeg"],
    ]);
    expect(docs[1]).toMatchObject({ url: "https://cdn.sanity.io/images/test/production/work-image-1200x800.jpg", filename: "work-image.jpg" });
    expect(await sanity.client.fetch<unknown[]>(q.recentWorksQuery, { limit: 1 })).toHaveLength(1);
  });

  it("companies: display order, only those with a logo, with logo size", async () => {
    const docs = await sanity.client.fetch<Record<string, unknown>[]>(q.companiesQuery, { limit: 50 });
    expect(docs.map((d) => [d.name, d.website ?? null])).toEqual([
      ["Acme Orthodontics", "https://acme.example"],
      ["Beta Dental", null],
    ]);
    expect(docs[0]).toMatchObject({ url: "https://cdn.sanity.io/images/test/production/logo-a-400x100.jpg", width: 400, height: 100 });
  });

  it("testimonials: display order, only those with a quote, photo optional", async () => {
    const docs = await sanity.client.fetch<Record<string, unknown>[]>(q.testimonialsQuery, { limit: 20 });
    expect(docs).toEqual([
      { id: "testimonial-a", name: "Dr Ava Chen", role: "Principal Dentist", linkedin: "https://www.linkedin.com/in/ava-chen", quote: "The photos transformed our website.", photoUrl: "https://cdn.sanity.io/images/test/production/avatar-a-400x400.jpg", imageUrl: "https://cdn.sanity.io/images/test/production/service-1600x2000.jpg", imageFocus: { x: 0.4, y: 0.2 } },
      { id: "testimonial-b", name: "Dr Ben Lee", role: null, linkedin: null, quote: "Easy to work with.", photoUrl: null, imageUrl: null, imageFocus: null },
    ]);
  });

  it("services: display order, only those with a photo, hotspot and caption when set", async () => {
    const docs = await sanity.client.fetch<Record<string, unknown>[]>(q.servicesQuery, { limit: 12 });
    const url = "https://cdn.sanity.io/images/test/production/service-1600x2000.jpg";
    expect(docs).toEqual([
      { id: "service-a", title: "Clinical photography", description: "Cases documented chairside.", url, width: 1600, height: 2000, focus: { x: 0.3, y: 0.6 }, caption: "Dr Ava Chen, Smile Co." },
      { id: "service-b", title: "Videography", description: null, url, width: 1600, height: 2000, focus: null, caption: null },
    ]);
  });

  it("faqs: display order, only those with an answer", async () => {
    expect(await sanity.client.fetch(q.faqsQuery, { limit: 20 })).toEqual([
      { id: "faq-a", question: "How long does a shoot take?", answer: "Usually half a day." },
      { id: "faq-b", question: "Do you travel?", answer: "Yes, Australia-wide." },
    ]);
  });

  it("team: display order, only those with a photo, nulls for missing fields", async () => {
    const docs = await sanity.client.fetch<Record<string, unknown>[]>(q.teamQuery, { limit: 6 });
    const photoUrl = "https://cdn.sanity.io/images/test/production/team-800x1000.jpg";
    expect(docs).toEqual([
      { id: "team-a", name: "Jaidyn Tam", role: "Photographer", bio: "Dental student and photographer.", linkedin: "https://www.linkedin.com/in/jaidyntam/", photoUrl, focus: { x: 0.5, y: 0.25 } },
      { id: "team-b", name: "Ayaan Ahmad", role: null, bio: null, linkedin: null, photoUrl, focus: null },
    ]);
  });

  it("metrics: sorted by display order, isPlused defaults to true", async () => {
    const docs = await sanity.client.fetch<Record<string, unknown>[]>(q.metricsQuery, { limit: 10 });
    expect(docs.map((d) => [d.title, d.number, d.isPlused, d.order])).toEqual([
      ["Hours of content", 400, true, 0],
      ["Projects completed", 30, false, 1],
      ["Years of experience", 9, true, 2],
    ]);
  });
});
