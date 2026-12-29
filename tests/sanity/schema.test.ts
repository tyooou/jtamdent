import { groupProblems, validateSchema } from "@sanity/schema/_internal";
import { describe, expect, it } from "vitest";
import { SINGLETON_TYPES, schemaTypes } from "@/sanity/schemaTypes";
import { VIMEO_URL_PATTERN } from "@/sanity/schemaTypes/video";

type Field = { name: string; type: string; fields?: Field[]; options?: { accept?: string; list?: { value: string }[] } };
const typeByName = (name: string) => schemaTypes.find((t) => t.name === name) as unknown as { name: string; type: string; fields: Field[] };
const field = (type: string, name: string) => typeByName(type).fields.find((f) => f.name === name)!;

describe("Sanity schema", () => {
  const problemsFor = (types: unknown[]) =>
    groupProblems(validateSchema(types).getTypes()).flatMap((group) =>
      group.problems.map((p) => `${group.path.map((s) => ("name" in s ? s.name : s.kind)).join(".")}: ${p.message}`),
    );

  it("compiles without errors or warnings", () => {
    expect(problemsFor(schemaTypes)).toEqual([]);
  });

  it("schema validation catches a broken type (sanity check for the test above)", () => {
    const broken = { name: "broken", type: "document", fields: [{ name: "x", type: "doesNotExist" }] };
    expect(problemsFor([...schemaTypes, broken]).join("\n")).toMatch(/doesNotExist/);
  });

  it("defines the expected document types", () => {
    expect(schemaTypes.map((t) => t.name).sort()).toEqual(
      ["about", "company", "contact", "faq", "landingVideo", "metric", "photo", "profile", "recentWork", "service", "subscriber", "teamMember", "testimonial", "unsubscribe", "video"].sort(),
    );
    schemaTypes.forEach((t) => expect(t.type).toBe("document"));
  });

  it("stores uploads as Sanity assets", () => {
    expect(field("photo", "image").type).toBe("image");
    expect(field("profile", "image").type).toBe("image");
    expect(field("profile", "image").fields?.map((f) => f.name)).toContain("alt");
    expect(field("landingVideo", "video")).toMatchObject({ type: "file", options: { accept: "video/*" } });
    expect(field("recentWork", "media")).toMatchObject({ type: "file", options: { accept: "image/*,video/*" } });
  });

  it("keeps the category and type options the frontend filters on", () => {
    const values = (type: string, name: string) => field(type, name).options?.list?.map((o) => o.value);
    expect(values("photo", "category")).toEqual(["commercial", "product"]);
    expect(values("video", "category")).toEqual(["promotional", "interview"]);
    expect(values("video", "aspectRatio")).toEqual(["16:9", "9:16"]);
    expect(values("landingVideo", "type")).toEqual(["desktop", "mobile"]);
  });

  it("treats About, Profile and Contact as singletons", () => {
    expect([...SINGLETON_TYPES].sort()).toEqual(["about", "contact", "profile"]);
  });

  it.each([
    ["https://vimeo.com/123456", true],
    ["https://player.vimeo.com/video/123456?h=abc", true],
    ["https://youtube.com/watch?v=123", false],
    ["https://vimeo.com/channels/staff", false],
  ])("vimeo URL validation: %s → %s", (url, ok) => {
    expect(VIMEO_URL_PATTERN.test(url)).toBe(ok);
  });
});
