import { describe, expect, it } from "vitest";
import { parsePagination, toPaginatedResponse } from "@/lib/pagination";

const params = (q: string) => new URLSearchParams(q);

describe("parsePagination", () => {
  it("defaults to page 1 with a limit of 10", () => {
    expect(parsePagination(params(""))).toEqual({ page: 1, limit: 10, start: 0, end: 10 });
  });

  it("converts page and limit into a GROQ slice", () => {
    expect(parsePagination(params("page=3&limit=5"))).toEqual({ page: 3, limit: 5, start: 10, end: 15 });
  });

  it("caps the limit", () => {
    expect(parsePagination(params("limit=1000")).limit).toBe(100);
    expect(parsePagination(params("limit=1000"), { maxLimit: 50 }).limit).toBe(50);
  });

  it.each(["page=0", "page=-2", "page=abc", "limit=0", "limit=-1", "limit=xyz"])(
    "falls back to defaults for invalid input (%s)",
    (q) => {
      const { page, limit } = parsePagination(params(q));
      expect(page).toBe(1);
      expect(limit).toBe(10);
    },
  );
});

describe("toPaginatedResponse", () => {
  it("reports a next page while results remain", () => {
    const res = toPaginatedResponse([1, 2], 5, parsePagination(params("page=1&limit=2")));
    expect(res).toMatchObject({ totalDocs: 5, totalPages: 3, hasNextPage: true, nextPage: 2, hasPrevPage: false, prevPage: null });
  });

  it("reports no next page on the last page, even when it is full", () => {
    const res = toPaginatedResponse([3, 4], 4, parsePagination(params("page=2&limit=2")));
    expect(res).toMatchObject({ totalPages: 2, hasNextPage: false, nextPage: null, hasPrevPage: true, prevPage: 1 });
  });

  it("handles an empty collection", () => {
    const res = toPaginatedResponse([], 0, parsePagination(params("")));
    expect(res).toMatchObject({ docs: [], totalDocs: 0, totalPages: 1, hasNextPage: false });
  });
});
