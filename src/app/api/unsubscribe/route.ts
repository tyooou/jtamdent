import { NextRequest, NextResponse } from "next/server";
import { writeClient } from "@/sanity/lib/client";
import { createGmailTransport, emailDocumentId, isValidEmail, normalizeEmail, NOTIFY_ADDRESS } from "@/lib/email";

const MAX_REASON_LENGTH = 2000;

function isConflict(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { statusCode?: number }).statusCode === 409;
}

export async function POST(request: NextRequest) {
  try {
    const { email, reason } = await request.json();

    if (!email || typeof email !== "string") {
      return NextResponse.json({ error: "Email is required." }, { status: 400 });
    }

    const normalized = normalizeEmail(email);
    if (!isValidEmail(normalized)) {
      return NextResponse.json({ error: "Invalid email format." }, { status: 400 });
    }

    const reasonText = typeof reason === "string" ? reason.trim().slice(0, MAX_REASON_LENGTH) : "";

    let result;
    try {
      // The ID is derived from the address, so `create` fails with 409 if it's already unsubscribed.
      result = await writeClient.create({
        _id: emailDocumentId("unsubscribe", normalized),
        _type: "unsubscribe",
        email: normalized,
        reason: reasonText,
      });
    } catch (createError) {
      if (isConflict(createError)) {
        return NextResponse.json({ error: "This email is already unsubscribed." }, { status: 400 });
      }
      throw createError;
    }

    const transporter = createGmailTransport();
    if (transporter) {
      try {
        await transporter.sendMail({
          from: process.env.GMAIL_USER,
          to: normalized,
          subject: "Unsubscribe Confirmation",
          text: `You have been successfully unsubscribed from our mailing list. If you did not request this, please contact us at ${NOTIFY_ADDRESS}.`,
        });

        await transporter.sendMail({
          from: process.env.GMAIL_USER,
          to: NOTIFY_ADDRESS,
          subject: `Unsubscribe Notification - ${normalized}`,
          text: `${normalized} has unsubscribed from the mailing list.${reasonText ? `\n\nReason: ${reasonText}` : ""}`,
        });
      } catch (emailError) {
        console.error("Error sending unsubscribe emails:", emailError);
      }
    }

    return NextResponse.json({ message: "Successfully unsubscribed", id: result._id }, { status: 200 });
  } catch (error) {
    console.error("Unsubscribe error:", error);
    return NextResponse.json({ error: "Failed to unsubscribe. Please try again later." }, { status: 500 });
  }
}
