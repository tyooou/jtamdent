import AxeBuilder from "@axe-core/playwright";
import { test, expect, visit } from "./fixtures";

const PAGES = ["/", "/photography", "/videography", "/about", "/unsubscribe"];

// Fails on serious and critical WCAG 2.1 A/AA violations; minor and moderate ones are listed only.
for (const path of PAGES) {
  test(`${path} has no serious accessibility violations`, async ({ page }, testInfo) => {
    await visit(page, path);
    // The landing video shows a pulsing "jtamdent" splash until it can play. Scan the page
    // behind it, which is what visitors use; the splash itself fades within a second or two.
    await page
      .waitForFunction(
        () => {
          const title = document.querySelector(".loading-title");
          const overlay = title?.closest(".fixed");
          return !overlay || getComputedStyle(overlay).opacity === "0";
        },
        undefined,
        { timeout: 15_000 },
      )
      .catch(() => {});

    // Embedded iframes (Vimeo, Instagram widget) are third-party content we can't fix, so
    // only the iframe elements themselves are checked, not what's inside them.
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .options({ iframes: false })
      .analyze();

    await testInfo.attach("axe-results.json", {
      body: JSON.stringify(results.violations, null, 2),
      contentType: "application/json",
    });

    const summary = results.violations.map(
      (v) => `[${v.impact}] ${v.id}: ${v.help} (${v.nodes.length}×) ${v.nodes[0]?.target.join(" ")}`,
    );
    const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    if (summary.length) console.log(`axe ${path}:\n  ${summary.join("\n  ")}`);

    expect(
      blocking.map((v) => `${v.id}: ${v.help}`),
      "serious/critical accessibility violations",
    ).toEqual([]);
  });
}
