/**
 * Fails if an environment variable the site needs in production is missing.
 * Reads the current environment (npm run check:env loads .env.local). It checks your local
 * values only; confirm Vercel's with `vercel env ls production` (see docs/RELEASE_CHECKLIST.md).
 */
import { readFileSync } from "node:fs";

const REQUIRED: Record<string, string> = {
  NEXT_PUBLIC_SANITY_PROJECT_ID: "every page's content",
  SANITY_API_WRITE_TOKEN: "brochure sign-ups and unsubscribes",
  GMAIL_USER: "contact form and notification emails",
  GMAIL_PASS: "contact form and notification emails",
};

// Have defaults or fallbacks in code, so they're reported but don't fail the check.
const OPTIONAL: Record<string, string> = {
  NEXT_PUBLIC_SANITY_DATASET: 'defaults to "production"',
  SANITY_API_READ_TOKEN: "falls back to the write token",
};

const isSet = (name: string) => (process.env[name] ?? "").trim() !== "";

const missing = Object.keys(REQUIRED).filter((name) => !isSet(name));
for (const [name, use] of Object.entries(REQUIRED)) {
  console.log(`${isSet(name) ? "✓" : "✗"} ${name} (${use})`);
}
for (const [name, note] of Object.entries(OPTIONAL)) {
  console.log(`${isSet(name) ? "✓" : "–"} ${name} (optional: ${note})`);
}

// Keep .env.example honest: every variable the code needs should be documented there.
const example = readFileSync(new URL("../.env.example", import.meta.url), "utf8");
const documented = new Set([...example.matchAll(/^([A-Z0-9_]+)=/gm)].map((m) => m[1]));
const undocumented = [...Object.keys(REQUIRED), ...Object.keys(OPTIONAL)].filter((n) => !documented.has(n));
if (undocumented.length) console.log(`\n✗ Not in .env.example: ${undocumented.join(", ")}`);

if (missing.length || undocumented.length) {
  console.error(`\nEnvironment check failed.`);
  process.exit(1);
}
console.log("\nEnvironment check passed.");
