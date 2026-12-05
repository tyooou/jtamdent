export type Pagination = { page: number; limit: number; start: number; end: number };

export type PaginatedResponse<T> = {
  docs: T[];
  totalDocs: number;
  limit: number;
  page: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  nextPage: number | null;
  prevPage: number | null;
};

function parsePositiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/** Reads `page` (1-based) and `limit` from a query string and turns them into a GROQ slice. */
export function parsePagination(
  params: URLSearchParams,
  { defaultLimit = 10, maxLimit = 100 }: { defaultLimit?: number; maxLimit?: number } = {},
): Pagination {
  const page = parsePositiveInt(params.get("page"), 1);
  const limit = Math.min(parsePositiveInt(params.get("limit"), defaultLimit), maxLimit);
  const start = (page - 1) * limit;
  return { page, limit, start, end: start + limit };
}

export function toPaginatedResponse<T>(docs: T[], totalDocs: number, { page, limit }: Pagination): PaginatedResponse<T> {
  const totalPages = Math.max(1, Math.ceil(totalDocs / limit));
  const hasNextPage = page < totalPages;
  const hasPrevPage = page > 1;
  return {
    docs,
    totalDocs,
    limit,
    page,
    totalPages,
    hasNextPage,
    hasPrevPage,
    nextPage: hasNextPage ? page + 1 : null,
    prevPage: hasPrevPage ? page - 1 : null,
  };
}
