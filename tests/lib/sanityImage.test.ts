import { describe, expect, it } from "vitest";
import { sanityImageSrcSet, sanityImageUrl } from "@/lib/sanityImage";
import { vimeoEmbedUrl, vimeoId } from "@/lib/vimeo";

const ORIGINAL = "https://cdn.sanity.io/images/p/production/abc-3936x2624.jpg";

describe("sanityImageUrl", () => {
  it("asks Sanity's image pipeline for a resized, re-encoded copy", () => {
    expect(sanityImageUrl(ORIGINAL, 1200)).toBe(`${ORIGINAL}?w=1200&q=75&fit=max&auto=format`);
    expect(sanityImageUrl(ORIGINAL, 2400, 80)).toBe(`${ORIGINAL}?w=2400&q=80&fit=max&auto=format`);
  });

  it("leaves non-Sanity URLs alone", () => {
    expect(sanityImageUrl("/local.jpg", 800)).toBe("/local.jpg");
    expect(sanityImageUrl("https://cdn.sanity.io/files/p/production/v.mp4", 800)).toBe("https://cdn.sanity.io/files/p/production/v.mp4");
  });
});

describe("sanityImageSrcSet", () => {
  it("offers standard widths up to the original, keeping the aspect ratio", () => {
    const set = sanityImageSrcSet(ORIGINAL, 3936, 2624)!;
    expect(set.map((s) => s.width)).toEqual([400, 800, 1200, 1600, 2400, 3936]);
    expect(set[0]).toEqual({ src: `${ORIGINAL}?w=400&q=75&fit=max&auto=format`, width: 400, height: 267 });
  });

  it("never upscales small images", () => {
    expect(sanityImageSrcSet(ORIGINAL, 900, 600)!.map((s) => s.width)).toEqual([400, 800, 900]);
  });

  it("returns undefined without dimensions or for other URLs", () => {
    expect(sanityImageSrcSet(ORIGINAL, 0, 0)).toBeUndefined();
    expect(sanityImageSrcSet("/local.jpg", 100, 100)).toBeUndefined();
  });
});

describe("vimeo", () => {
  it("extracts the ID from share and player URLs", () => {
    expect(vimeoId("https://vimeo.com/1211632335?share=copy&fl=sv")).toBe("1211632335");
    expect(vimeoId("https://player.vimeo.com/video/222")).toBe("222");
    expect(vimeoId("https://youtube.com/watch?v=x")).toBeNull();
  });

  it("builds a clean embed URL, optionally autoplaying", () => {
    expect(vimeoEmbedUrl("https://vimeo.com/111?share=copy")).toBe(
      "https://player.vimeo.com/video/111?title=0&byline=0&portrait=0&badge=0&autopause=0",
    );
    expect(vimeoEmbedUrl("https://vimeo.com/111", { autoplay: true })).toContain("&autoplay=1");
  });
});
