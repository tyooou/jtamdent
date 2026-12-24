import { test as base, expect, type Page } from "@playwright/test";

/** Routes that write to Sanity or send email. E2E tests must never reach them for real. */
export const WRITE_ROUTES = ["/api/contact", "/api/email", "/api/unsubscribe"] as const;

// Vercel's analytics scripts only exist on Vercel, so they 404 locally.
const IGNORED_PATHS = [/\/_vercel\/(insights|speed-insights)\//];
// Origins whose failures are site bugs. Errors from other origins (Vimeo's bot checks inside
// embeds, the Instagram widget) are third-party noise.
const FIRST_PARTY_HOSTS = ["cdn.sanity.io"];

type Fixtures = {
  /** First-party console errors, uncaught exceptions and failed /api responses seen during the test. */
  pageErrors: string[];
};

export const test = base.extend<Fixtures>({
  page: async ({ page }, provide) => {
    // Safety net: abort any write request a test didn't explicitly mock. Routes registered
    // later in a test take precedence over this one.
    for (const route of WRITE_ROUTES) {
      await page.route(`**${route}`, (r) => r.abort("blockedbyclient"));
    }
    await provide(page);
  },

  pageErrors: async ({ page, baseURL }, provide) => {
    const errors: string[] = [];
    const siteHost = new URL(baseURL!).host;

    const isFirstParty = (source: string) => {
      if (!source) return true;
      try {
        const url = new URL(source);
        if (IGNORED_PATHS.some((re) => re.test(url.pathname))) return false;
        return url.host === siteHost || FIRST_PARTY_HOSTS.includes(url.host);
      } catch {
        return true;
      }
    };

    page.on("console", (msg) => {
      if (msg.type() !== "error") return;
      const source = msg.location().url;
      if (isFirstParty(source)) errors.push(`console: ${msg.text()}${source ? ` (${source})` : ""}`);
    });
    page.on("pageerror", (err) => errors.push(`uncaught: ${err.message}`));
    page.on("response", (res) => {
      const url = new URL(res.url());
      if (url.host === siteHost && url.pathname.startsWith("/api/") && res.status() >= 400) {
        errors.push(`api: ${res.status()} ${url.pathname}${url.search}`);
      }
    });

    await provide(errors);
  },
});

const inFlightApi = new WeakMap<Page, Set<object>>();

function trackApi(page: Page) {
  if (inFlightApi.has(page)) return inFlightApi.get(page)!;
  const pending = new Set<object>();
  const isApi = (url: string) => new URL(url).pathname.startsWith("/api/");
  page.on("request", (req) => isApi(req.url()) && pending.add(req));
  page.on("requestfinished", (req) => pending.delete(req));
  page.on("requestfailed", (req) => pending.delete(req));
  inFlightApi.set(page, pending);
  return pending;
}

/**
 * Opens a page and waits for its own data fetching to finish. Doesn't wait for the browser's
 * load event or network idle: Vimeo and Instagram iframes can hold those up for most of a minute.
 */
export async function visit(page: Page, path: string) {
  const pending = trackApi(page);
  const response = await page.goto(path, { waitUntil: "domcontentloaded" });
  await settle(page, pending);
  return response;
}

/** Waits until no /api request has been in flight for 750ms (at most 15s). */
export async function settle(page: Page, pending = trackApi(page)) {
  const deadline = Date.now() + 15_000;
  let quietSince = Date.now();
  while (Date.now() < deadline) {
    if (pending.size > 0) quietSince = Date.now();
    else if (Date.now() - quietSince >= 750) return;
    await page.waitForTimeout(100);
  }
}

export { expect };
