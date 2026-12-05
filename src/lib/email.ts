import { createHash } from "crypto";
import nodemailer from "nodemailer";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const NOTIFY_ADDRESS = "info@jtamdent.com.au";

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email);
}

/**
 * Deterministic Sanity document ID for an email address, so each address maps to one document
 * (Sanity has no unique-field constraint). Hashed so the address isn't exposed in the ID.
 */
export function emailDocumentId(prefix: string, email: string): string {
  const hash = createHash("sha256").update(normalizeEmail(email)).digest("hex").slice(0, 32);
  return `${prefix}-${hash}`;
}

/** Gmail transport, or null when GMAIL_USER / GMAIL_PASS aren't configured. */
export function createGmailTransport() {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_PASS) return null;
  return nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_PASS },
  });
}
