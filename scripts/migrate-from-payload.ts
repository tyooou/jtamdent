/**
 * Usage:
 *   npm run migrate:payload -- --dry-run         check what would be copied; writes nothing
 *   npm run migrate:payload                      copy everything not yet in Sanity
 *   npm run migrate:payload -- --overwrite       replace documents already in Sanity
 *   npm run migrate:payload -- --only=photos,metrics
 *
 * Reads env from .env.local. Needs the old SUPABASE_* values plus the NEXT_PUBLIC_SANITY_* values
 * and SANITY_API_WRITE_TOKEN.
 */
import { GetObjectCommand, HeadObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { createClient } from "@sanity/client";
import pg from "pg";
import { migrate, PLANS, type Source, type Storage, type Target } from "./payload-migration";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`Missing environment variable: ${name}`);
    process.exit(1);
  }
  return value;
}

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const overwrite = args.includes("--overwrite");
const only = args.find((a) => a.startsWith("--only="))?.slice("--only=".length).split(",").filter(Boolean);

const unknownTables = only?.filter((t) => !PLANS.some((p) => p.table === t));
if (unknownTables?.length) {
  console.error(`Unknown table(s): ${unknownTables.join(", ")}. Valid: ${PLANS.map((p) => p.table).join(", ")}`);
  process.exit(1);
}

const schema = process.env.SUPABASE_DB_SCHEMA || "public";
const pool = new pg.Pool({ connectionString: requireEnv("SUPABASE_DATABASE_URL") });

const source: Source = {
  async tableExists(table) {
    const { rows } = await pool.query("select to_regclass($1) as t", [`"${schema}"."${table}"`]);
    return rows[0]?.t !== null;
  },
  async rows(table) {
    // Table names come from the fixed migration plan, never from input.
    const { rows } = await pool.query(`select * from "${schema}"."${table}" order by created_at asc nulls first, id asc`);
    return rows;
  },
};

const bucket = requireEnv("SUPABASE_STORAGE_BUCKET");
const s3 = new S3Client({
  endpoint: process.env.SUPABASE_S3_ENDPOINT || "https://bilxtwjbsoytjxqwgbmk.storage.supabase.co/storage/v1/s3",
  region: process.env.SUPABASE_S3_REGION || "ap-southeast-2",
  forcePathStyle: true,
  credentials: {
    accessKeyId: requireEnv("SUPABASE_ACCESS_KEY_ID"),
    secretAccessKey: requireEnv("SUPABASE_SECRET_ACCESS_KEY"),
  },
});

const storage: Storage = {
  async exists(key) {
    try {
      await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
      return true;
    } catch {
      return false;
    }
  },
  async download(key) {
    const res = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    if (!res.Body) throw new Error(`empty response for ${key}`);
    return Buffer.from(await res.Body.transformToByteArray());
  },
};

const target = createClient({
  projectId: requireEnv("NEXT_PUBLIC_SANITY_PROJECT_ID"),
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion: process.env.NEXT_PUBLIC_SANITY_API_VERSION || "2025-02-19",
  token: dryRun ? process.env.SANITY_API_WRITE_TOKEN : requireEnv("SANITY_API_WRITE_TOKEN"),
  useCdn: false,
  perspective: "raw",
}) as unknown as Target;

console.log(`${dryRun ? "DRY RUN: nothing will be written. " : ""}Migrating Payload → Sanity${overwrite ? " (overwriting)" : ""}\n`);

try {
  const reports = await migrate({ source, storage, target }, { dryRun, overwrite, only, log: console.log });
  const failed = reports.reduce((n, r) => n + r.failed.length, 0);
  const created = reports.reduce((n, r) => n + r.created, 0);
  console.log(`\n${created} document(s) ${dryRun ? "would be created" : "created"}, ${failed} failure(s).`);
  process.exitCode = failed ? 1 : 0;
} catch (err) {
  console.error("\nMigration stopped:", err);
  process.exitCode = 1;
} finally {
  await pool.end();
}
