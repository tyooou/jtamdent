import { afterEach, describe, expect, it, vi } from "vitest";
import { createGmailTransport, emailDocumentId, isValidEmail, normalizeEmail } from "@/lib/email";

describe("email helpers", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("normalizes case and whitespace", () => {
    expect(normalizeEmail("  Jane.Doe@Example.COM ")).toBe("jane.doe@example.com");
  });

  it.each(["a@b.co", "first.last+tag@clinic.com.au"])("accepts %s", (email) => {
    expect(isValidEmail(email)).toBe(true);
  });

  it.each(["", "plain", "no@tld", "two words@x.com", "@x.com"])("rejects %j", (email) => {
    expect(isValidEmail(email)).toBe(false);
  });

  it("derives one stable, valid Sanity ID per address regardless of case", () => {
    const id = emailDocumentId("subscriber", "Jane@Example.com");
    expect(id).toBe(emailDocumentId("subscriber", " jane@example.com"));
    expect(id).not.toBe(emailDocumentId("subscriber", "john@example.com"));
    expect(id).not.toBe(emailDocumentId("unsubscribe", "jane@example.com"));
    // Sanity IDs: letters, digits, '-', '_' (no '.', which would make it a path); and no raw address.
    expect(id).toMatch(/^subscriber-[a-f0-9]{32}$/);
  });

  it("only creates a mail transport when Gmail credentials are configured", () => {
    vi.stubEnv("GMAIL_USER", "");
    vi.stubEnv("GMAIL_PASS", "");
    expect(createGmailTransport()).toBeNull();

    vi.stubEnv("GMAIL_USER", "sender@gmail.com");
    vi.stubEnv("GMAIL_PASS", "app-password");
    expect(createGmailTransport()).not.toBeNull();
  });
});
