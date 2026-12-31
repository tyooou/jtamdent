import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { emailDocumentId } from "@/lib/email";
import { sanity, sendMail } from "../helpers/mocks";

vi.mock("@/sanity/lib/client", async () => {
  const { sanity } = await import("../helpers/mocks");
  return { readClient: sanity.client, writeClient: sanity.client };
});

vi.mock("nodemailer", async () => {
  const { sendMail } = await import("../helpers/mocks");
  return { default: { createTransport: vi.fn(() => ({ sendMail })) } };
});

import { POST as postContact } from "@/app/api/contact/route";
import { POST as postEmail } from "@/app/api/email/route";
import { POST as postUnsubscribe } from "@/app/api/unsubscribe/route";

const post = (path: string, body: unknown) =>
  new NextRequest(new URL(path, "http://localhost"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

beforeEach(() => {
  sanity.reset([]);
  sendMail.mockClear();
  vi.stubEnv("GMAIL_USER", "sender@gmail.com");
  vi.stubEnv("GMAIL_PASS", "app-password");
  vi.spyOn(console, "error").mockImplementation(() => {});
  return () => vi.unstubAllEnvs();
});

describe("POST /api/email (brochure sign-up)", () => {
  it("stores the address in Sanity and notifies the inbox", async () => {
    const res = await postEmail(post("/api/email", { email: "Dr.Smith@Clinic.com" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: "Email saved successfully!" });

    expect(sanity.ofType("subscriber")).toEqual([
      expect.objectContaining({ _id: emailDocumentId("subscriber", "dr.smith@clinic.com"), email: "dr.smith@clinic.com" }),
    ]);
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ to: "info@jtamdent.com.au", subject: "New Brochure Sign-Up", replyTo: "dr.smith@clinic.com" }),
    );
  });

  it("does not duplicate a repeat sign-up", async () => {
    await postEmail(post("/api/email", { email: "a@b.com" }));
    const res = await postEmail(post("/api/email", { email: "A@B.com " }));
    expect(res.status).toBe(200);
    expect(sanity.ofType("subscriber")).toHaveLength(1);
  });

  it.each([[{}], [{ email: "" }], [{ email: 42 }]])("rejects a missing email %j", async (body) => {
    const res = await postEmail(post("/api/email", body));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ message: "Email is required." });
    expect(sanity.ofType("subscriber")).toHaveLength(0);
  });

  it("rejects a malformed email", async () => {
    const res = await postEmail(post("/api/email", { email: "not-an-email" }));
    expect(res.status).toBe(400);
    expect(sanity.ofType("subscriber")).toHaveLength(0);
  });

  it("still saves when mail credentials are missing", async () => {
    vi.stubEnv("GMAIL_USER", "");
    const res = await postEmail(post("/api/email", { email: "a@b.com" }));
    expect(res.status).toBe(200);
    expect(sanity.ofType("subscriber")).toHaveLength(1);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("still succeeds when the notification email fails", async () => {
    sendMail.mockRejectedValueOnce(new Error("smtp down"));
    expect((await postEmail(post("/api/email", { email: "a@b.com" }))).status).toBe(200);
  });

  it("returns 500 when Sanity rejects the write", async () => {
    vi.spyOn(sanity.client, "createIfNotExists").mockRejectedValueOnce(new Error("Insufficient permissions"));
    const res = await postEmail(post("/api/email", { email: "a@b.com" }));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ message: "Failed to save email." });
  });

  it("returns 500 on invalid JSON", async () => {
    expect((await postEmail(post("/api/email", "{not json"))).status).toBe(500);
  });
});

describe("POST /api/unsubscribe", () => {
  it("records the unsubscribe and emails both parties", async () => {
    const res = await postUnsubscribe(post("/api/unsubscribe", { email: "Jane@Example.com", reason: "  Too many emails  " }));
    expect(res.status).toBe(200);
    const id = emailDocumentId("unsubscribe", "jane@example.com");
    expect(await res.json()).toEqual({ message: "Successfully unsubscribed", id });

    expect(sanity.docs.get(id)).toMatchObject({ _type: "unsubscribe", email: "jane@example.com", reason: "Too many emails" });
    expect(sendMail).toHaveBeenCalledTimes(2);
    expect(sendMail).toHaveBeenNthCalledWith(1, expect.objectContaining({ to: "jane@example.com", subject: "Unsubscribe Confirmation" }));
    expect(sendMail).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ to: "info@jtamdent.com.au", text: expect.stringContaining("Reason: Too many emails") }),
    );
  });

  it("stores an empty reason when none is given", async () => {
    await postUnsubscribe(post("/api/unsubscribe", { email: "a@b.com" }));
    expect(sanity.ofType("unsubscribe")[0]).toMatchObject({ reason: "" });
    expect(sendMail).toHaveBeenLastCalledWith(expect.objectContaining({ text: "a@b.com has unsubscribed from the mailing list." }));
  });

  it("caps very long reasons", async () => {
    await postUnsubscribe(post("/api/unsubscribe", { email: "a@b.com", reason: "x".repeat(5000) }));
    expect((sanity.ofType("unsubscribe")[0].reason as string).length).toBe(2000);
  });

  it("rejects an address that is already unsubscribed", async () => {
    await postUnsubscribe(post("/api/unsubscribe", { email: "a@b.com" }));
    sendMail.mockClear();
    const res = await postUnsubscribe(post("/api/unsubscribe", { email: "A@b.com" }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "This email is already unsubscribed." });
    expect(sanity.ofType("unsubscribe")).toHaveLength(1);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("requires an email", async () => {
    const res = await postUnsubscribe(post("/api/unsubscribe", { reason: "x" }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Email is required." });
  });

  it("rejects a malformed email", async () => {
    const res = await postUnsubscribe(post("/api/unsubscribe", { email: "bad@" }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Invalid email format." });
  });

  it("returns 500 on unexpected Sanity errors", async () => {
    vi.spyOn(sanity.client, "create").mockRejectedValueOnce(Object.assign(new Error("unauthorized"), { statusCode: 401 }));
    const res = await postUnsubscribe(post("/api/unsubscribe", { email: "a@b.com" }));
    expect(res.status).toBe(500);
  });
});

describe("POST /api/contact", () => {
  it("sends the message to the inbox", async () => {
    const res = await postContact(post("/api/contact", { name: "Dr Lee", email: "lee@clinic.com", message: "Hi", location: "Melbourne" }));
    expect(res.status).toBe(200);
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "info@jtamdent.com.au",
        replyTo: "lee@clinic.com",
        subject: "New Contact Form Submission from Dr Lee (Melbourne)",
        text: "Name: Dr Lee\nEmail: lee@clinic.com\nMessage: Hi\nLocation: Melbourne",
      }),
    );
  });

  it("requires every field", async () => {
    expect((await postContact(post("/api/contact", { name: "x", email: "y@z.com", location: "Perth" }))).status).toBe(400);
    expect((await postContact(post("/api/contact", { name: "x", email: "y@z.com", message: "m" }))).status).toBe(400);
  });

  it("accepts only the listed locations", async () => {
    const res = await postContact(post("/api/contact", { name: "x", email: "y@z.com", message: "m", location: "Perth" }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ message: "Invalid location." });
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("rejects an invalid email so replies aren't lost", async () => {
    const res = await postContact(post("/api/contact", { name: "x", email: "not an email", message: "m", location: "Sydney" }));
    expect(res.status).toBe(400);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("returns 500 without mail credentials", async () => {
    vi.stubEnv("GMAIL_PASS", "");
    expect((await postContact(post("/api/contact", { name: "x", email: "y@z.com", message: "m", location: "Sydney" }))).status).toBe(500);
  });
});
