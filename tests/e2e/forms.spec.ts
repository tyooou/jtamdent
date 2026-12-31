import type { Page, Request } from "@playwright/test";
import { test, expect, visit } from "./fixtures";

// Every form endpoint is mocked here, so no Sanity documents are written and no email is sent.
async function mockPost(page: Page, path: string, status: number, body: object) {
  const requests: Request[] = [];
  await page.route(`**${path}`, async (route) => {
    requests.push(route.request());
    await route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  });
  return requests;
}

test.describe("contact form", () => {
  test("sends name, email, message and location", async ({ page }) => {
    const requests = await mockPost(page, "/api/contact", 200, { message: "Message sent successfully!" });
    await visit(page, "/");

    await page.getByLabel("Name").fill("Test User");
    await page.locator("form").filter({ has: page.getByLabel("Message") }).getByLabel("Email").fill("test@example.com");
    await page.getByLabel("Message").fill("Hello from the release audit.");
    await page.getByRole("combobox", { name: "Location" }).click();
    await page.getByRole("option", { name: "Melbourne" }).click();
    await page.getByRole("button", { name: "Send", exact: true }).click();

    await expect(page.getByText("Your message has been sent")).toBeVisible();
    expect(requests[0].postDataJSON()).toEqual({
      name: "Test User",
      email: "test@example.com",
      message: "Hello from the release audit.",
      location: "Melbourne",
    });
  });

  test("required fields block an empty submit", async ({ page }) => {
    const requests = await mockPost(page, "/api/contact", 200, {});
    await visit(page, "/");
    await page.getByRole("button", { name: "Send", exact: true }).click();
    expect(requests).toHaveLength(0);
  });
});

test.describe("unsubscribe", () => {
  test("submits email and reason", async ({ page }) => {
    const requests = await mockPost(page, "/api/unsubscribe", 200, { message: "Successfully unsubscribed", id: "x" });
    await visit(page, "/unsubscribe");

    await page.getByPlaceholder("your.email@example.com").fill("test@example.com");
    await page.getByPlaceholder("Reason (optional)").fill("Testing");
    await page.getByRole("button", { name: "Unsubscribe" }).click();

    await expect(page.getByText("successfully unsubscribed")).toBeVisible();
    expect(requests[0].postDataJSON()).toEqual({ email: "test@example.com", reason: "Testing" });
  });

  test("'Return to home' does not submit the form", async ({ page }) => {
    await visit(page, "/unsubscribe");
    // A <button> inside a <form> defaults to type="submit", so a "Return to home" button there
    // would also post the unsubscribe request. Checked via markup because the navigation races
    // the request, which makes a network assertion flaky.
    const form = page.locator("form").filter({ has: page.getByPlaceholder("Reason (optional)") });
    await expect(form.getByRole("link", { name: /Return to home/ })).toHaveAttribute("href", "/");
    await expect(
      form.locator('button:not([type="button"]):not([type="reset"])'),
      "only the Unsubscribe button may submit the form",
    ).toHaveCount(1);
  });
});
