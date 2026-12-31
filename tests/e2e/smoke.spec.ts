import { test, expect, visit } from "./fixtures";

// Reads real content from Sanity (GET only), so this needs .env.local or a deployed site.
const PAGES = [
  { path: "/", heading: "Dental content simplified.", title: "jtamdent - Dental Photography & Videography" },
  { path: "/photography", heading: "Photography", title: "Dental Photography | jtamdent" },
  { path: "/videography", heading: "Videography", title: "Dental Videography | jtamdent" },
  { path: "/about", heading: "About us", title: "About us | jtamdent" },
  { path: "/unsubscribe", heading: "Unsubscribe", title: "Unsubscribe | jtamdent" },
];

for (const { path, heading, title } of PAGES) {
  test(`${path} renders without errors`, async ({ page, pageErrors }) => {
    const response = await visit(page, path);
    expect(response?.status(), "HTTP status").toBe(200);
    // Each page has its own title for search results (pageMetadata in lib/metadata.ts).
    await expect(page).toHaveTitle(title);
    await expect(page.getByRole("heading", { name: heading }).first()).toBeVisible();
    expect(pageErrors, "console errors, uncaught exceptions or failed API calls").toEqual([]);
  });
}

test("about page loads content from Sanity", async ({ page }) => {
  await visit(page, "/about");
  // A team member's name, or the older About heading until there is one; both come from the CMS,
  // so an empty dataset or broken query leaves it blank.
  await expect(page.locator("main article h3, main h2:not(.sr-only)").first()).not.toBeEmpty();
});

test("photography grid shows resized photos, not full-size originals", async ({ page }) => {
  await visit(page, "/photography");
  const img = page.locator("main img").first();
  await expect(img).toBeVisible();
  // Originals are often 3–5 MB each; the grid must request Sanity's resized copies.
  const src = await img.evaluate((el: HTMLImageElement) => el.currentSrc);
  expect(src).toMatch(/cdn\.sanity\.io\/images\/.+[?&]w=\d+/);
});

test("pages other than home don't download the landing video", async ({ page }) => {
  const videoRequests: string[] = [];
  page.on("request", (req) => {
    if (req.url().includes("/api/landing-videos") || req.resourceType() === "media") videoRequests.push(req.url());
  });
  await visit(page, "/photography");
  expect(videoRequests).toEqual([]);
});

test("videography loads Vimeo players only on click", async ({ page }) => {
  await visit(page, "/videography");
  await expect(page.locator("main iframe")).toHaveCount(0);
  await page.getByRole("button", { name: /^Play / }).first().click();
  await expect(page.locator('main iframe[src*="player.vimeo.com"]')).toHaveCount(1);
});

test("favicons are served", async ({ request }) => {
  for (const path of ["/favicon.ico", "/favicon.svg", "/icon-192.png", "/apple-touch-icon.png"]) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
});

test("/admin redirects to the studio", async ({ request }) => {
  const res = await request.get("/admin", { maxRedirects: 0 });
  expect(res.status()).toBe(307);
  expect(res.headers()["location"]).toMatch(/\/studio$/);
});

test("/studio serves the Sanity Studio", async ({ request }) => {
  const res = await request.get("/studio");
  expect(res.status()).toBe(200);
});

test("link previews get an absolute share image", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", "https://www.jtamdent.com.au/og-image.jpg");
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  const image = await page.request.get("/og-image.jpg");
  expect(image.status()).toBe(200);
  expect((await image.body()).length, "share image should stay small").toBeLessThan(300_000);
});

test("unknown pages return 404", async ({ request }) => {
  const res = await request.get("/this-page-does-not-exist");
  expect(res.status()).toBe(404);
});

test.describe("content API", () => {
  // Only run once; the API doesn't depend on the viewport.
  test.skip(({ isMobile }) => isMobile, "desktop only");

  const ENDPOINTS = [
    "/api/about",
    "/api/profile",
    "/api/metrics?limit=10",
    "/api/companies?limit=50",
    "/api/testimonials?limit=20",
    "/api/services?limit=12",
    "/api/team?limit=6",
    "/api/faqs?limit=20",
    "/api/contact-photo",
    "/api/recent-works?limit=10",
    "/api/photos?limit=5",
    "/api/videos?limit=5",
    "/api/landing-videos?type=desktop",
    "/api/landing-videos?type=mobile",
  ];

  for (const endpoint of ENDPOINTS) {
    test(`GET ${endpoint} returns 200 JSON`, async ({ request }) => {
      const res = await request.get(endpoint);
      expect(res.status()).toBe(200);
      expect(res.headers()["content-type"]).toContain("application/json");
      expect(res.headers()["cache-control"], "CDN caching").toContain("s-maxage=");
      const body = await res.json();
      if ("docs" in body) expect(body.docs.length, "empty collection in Sanity").toBeGreaterThan(0);
    });
  }
});
