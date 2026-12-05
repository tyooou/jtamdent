/**
 * Copies content from the old Payload CMS (Supabase Postgres + Supabase S3 storage) into Sanity.
 *
 * Safe to re-run: every Sanity document gets a deterministic ID derived from its Payload row
 * (or, for email lists, the same ID the live API routes use), and existing documents are
 * skipped unless `overwrite` is set. Rows that fail (e.g. a missing file) are reported and the
 * rest of the migration continues.
 */
import { emailDocumentId, normalizeEmail } from "../src/lib/email";

export type Row = Record<string, unknown>;

/** Reads Payload's Postgres tables. Rows should come back oldest first. */
export interface Source {
  tableExists(table: string): Promise<boolean>;
  rows(table: string): Promise<Row[]>;
}

/** Reads uploaded files from Payload's S3 bucket. */
export interface Storage {
  exists(key: string): Promise<boolean>;
  download(key: string): Promise<Buffer>;
}

type SanityDoc = { _id: string; _type: string; [key: string]: unknown };

/** The subset of @sanity/client the migration uses. */
export interface Target {
  fetch<T>(query: string, params?: Record<string, unknown>): Promise<T>;
  createIfNotExists(doc: SanityDoc): Promise<unknown>;
  createOrReplace(doc: SanityDoc): Promise<unknown>;
  assets: {
    upload(kind: "image" | "file", body: Buffer, options: { filename?: string; contentType?: string }): Promise<{ _id: string }>;
  };
}

export type MigrationOptions = {
  dryRun?: boolean;
  overwrite?: boolean;
  /** Payload table names to migrate; defaults to all. */
  only?: string[];
  log?: (message: string) => void;
};

export type TableReport = {
  table: string;
  type: string;
  found: number;
  created: number;
  skipped: number;
  failed: { row: unknown; reason: string }[];
  missingTable?: boolean;
};

type Upload = { field: string; kind: "image" | "file"; extra?: (row: Row) => Record<string, unknown> };

type Plan = {
  table: string;
  type: string;
  /** Only the newest row is migrated, into a fixed document ID. */
  singleton?: boolean;
  id: (row: Row) => string | null;
  fields: (row: Row) => Record<string, unknown> | null;
  upload?: Upload;
};

/** Payload's Postgres adapter stores camelCase fields as snake_case columns. */
function col(row: Row, field: string): unknown {
  if (field in row) return row[field];
  const snake = field.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
  return row[snake];
}

const str = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() !== "" ? value : undefined;

function num(value: unknown): number | undefined {
  if (value === null || value === undefined || value === "") return undefined;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function iso(value: unknown): string | undefined {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" && !Number.isNaN(Date.parse(value))) return new Date(value).toISOString();
  return undefined;
}

/** Drops undefined values so Sanity documents don't carry empty keys. */
function compact(obj: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
}

function emailFields(row: Row): { email: string } | null {
  const email = str(col(row, "email"));
  return email ? { email: normalizeEmail(email) } : null;
}

export const PLANS: Plan[] = [
  {
    table: "photos",
    type: "photo",
    id: (r) => `photo-${r.id}`,
    fields: (r) => ({ title: str(col(r, "title")), description: str(col(r, "description")), category: str(col(r, "category")) ?? "commercial" }),
    upload: { field: "image", kind: "image" },
  },
  {
    table: "videos",
    type: "video",
    id: (r) => `video-${r.id}`,
    fields: (r) => {
      const vimeoUrl = str(col(r, "vimeoUrl"));
      if (!vimeoUrl) return null;
      return {
        title: str(col(r, "title")),
        description: str(col(r, "description")),
        category: str(col(r, "category")) ?? "promotional",
        vimeoUrl,
        aspectRatio: str(col(r, "aspectRatio")) ?? "16:9",
      };
    },
  },
  {
    table: "recent_works",
    type: "recentWork",
    id: (r) => `recentWork-${r.id}`,
    fields: (r) => ({ title: str(col(r, "title")), description: str(col(r, "description")) }),
    upload: { field: "media", kind: "file" },
  },
  {
    table: "landing_videos",
    type: "landingVideo",
    id: (r) => `landingVideo-${r.id}`,
    fields: (r) => ({ label: str(col(r, "label")), type: str(col(r, "type")) }),
    upload: { field: "video", kind: "file" },
  },
  {
    table: "metrics",
    type: "metric",
    id: (r) => `metric-${r.id}`,
    fields: (r) => ({
      title: str(col(r, "title")),
      description: str(col(r, "description")),
      number: num(col(r, "number")),
      isPlused: col(r, "isPlused") ?? true,
      order: num(col(r, "order")) ?? 0,
    }),
  },
  {
    table: "about",
    type: "about",
    singleton: true,
    id: () => "about",
    fields: (r) => ({ heading: str(col(r, "heading")), content: str(col(r, "content")) }),
  },
  {
    table: "profile",
    type: "profile",
    singleton: true,
    id: () => "profile",
    fields: () => ({}),
    upload: { field: "image", kind: "image", extra: (r) => compact({ alt: str(col(r, "alt")) }) },
  },
  {
    table: "emails",
    type: "subscriber",
    id: (r) => {
      const fields = emailFields(r);
      return fields ? emailDocumentId("subscriber", fields.email) : null;
    },
    fields: emailFields,
  },
  {
    table: "unsubscribe",
    type: "unsubscribe",
    id: (r) => {
      const fields = emailFields(r);
      return fields ? emailDocumentId("unsubscribe", fields.email) : null;
    },
    fields: (r) => {
      const fields = emailFields(r);
      return fields ? { ...fields, reason: str(col(r, "reason")) ?? "" } : null;
    },
  },
];

/** S3 key of a Payload upload: `<prefix>/<filename>`, or just the filename when no prefix is set. */
export function storageKey(row: Row): string | null {
  const filename = str(col(row, "filename"));
  if (!filename) return null;
  const prefix = str(col(row, "prefix"))?.replace(/^\/+|\/+$/g, "");
  return prefix ? `${prefix}/${filename}` : filename;
}

function newest(rows: Row[]): Row {
  const time = (r: Row) => Date.parse(iso(col(r, "updatedAt")) ?? iso(col(r, "createdAt")) ?? "") || 0;
  return rows.reduce((a, b) => (time(b) >= time(a) ? b : a));
}

export async function migrate(
  { source, storage, target }: { source: Source; storage: Storage; target: Target },
  { dryRun = false, overwrite = false, only, log = () => {} }: MigrationOptions = {},
): Promise<TableReport[]> {
  const reports: TableReport[] = [];

  for (const plan of PLANS) {
    if (only && !only.includes(plan.table)) continue;

    const report: TableReport = { table: plan.table, type: plan.type, found: 0, created: 0, skipped: 0, failed: [] };
    reports.push(report);

    if (!(await source.tableExists(plan.table))) {
      report.missingTable = true;
      log(`- ${plan.table}: table not found, skipping`);
      continue;
    }

    let rows = await source.rows(plan.table);
    report.found = rows.length;
    if (plan.singleton && rows.length > 1) {
      log(`- ${plan.table}: ${rows.length} rows; migrating only the newest`);
      rows = [newest(rows)];
      report.skipped += report.found - 1;
    }

    const ids = rows.map(plan.id).filter((id): id is string => !!id);
    const existing = new Set(
      ids.length ? await target.fetch<string[]>(`*[_id in $ids]._id`, { ids }) : [],
    );
    const seen = new Set<string>();

    for (const row of rows) {
      const id = plan.id(row);
      const fields = plan.fields(row);
      if (!id || !fields) {
        report.failed.push({ row: row.id, reason: "missing required data" });
        continue;
      }
      // Two rows can map to one document (e.g. the same email in different letter case).
      if (seen.has(id) || (existing.has(id) && !overwrite)) {
        report.skipped++;
        continue;
      }
      seen.add(id);

      const doc: SanityDoc = compact({
        _id: id,
        _type: plan.type,
        _createdAt: iso(col(row, "createdAt")),
        ...fields,
      }) as SanityDoc;

      try {
        if (plan.upload) {
          const key = storageKey(row);
          if (!key) throw new Error("row has no filename");
          if (dryRun) {
            if (!(await storage.exists(key))) throw new Error(`file not found in storage: ${key}`);
          } else {
            const body = await storage.download(key);
            const asset = await target.assets.upload(plan.upload.kind, body, {
              filename: str(col(row, "filename")),
              contentType: str(col(row, "mimeType")),
            });
            doc[plan.upload.field] = {
              _type: plan.upload.kind,
              asset: { _type: "reference", _ref: asset._id },
              ...plan.upload.extra?.(row),
            };
          }
        }

        if (!dryRun) {
          await (overwrite ? target.createOrReplace(doc) : target.createIfNotExists(doc));
        }
        report.created++;
      } catch (err) {
        report.failed.push({ row: row.id, reason: err instanceof Error ? err.message : String(err) });
      }
    }

    log(
      `- ${plan.table} → ${plan.type}: ${report.found} found, ${report.created} ${dryRun ? "would be created" : "created"}, ` +
        `${report.skipped} skipped, ${report.failed.length} failed`,
    );
    for (const f of report.failed) log(`    row ${String(f.row)}: ${f.reason}`);
  }

  return reports;
}
