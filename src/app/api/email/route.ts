import { NextRequest, NextResponse } from "next/server";
import { writeClient } from "@/sanity/lib/client";
import { createGmailTransport, emailDocumentId, isValidEmail, normalizeEmail, NOTIFY_ADDRESS } from "@/lib/email";

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();
    if (!email || typeof email !== "string") {
      return NextResponse.json({ message: "Email is required." }, { status: 400 });
    }

    const normalized = normalizeEmail(email);
    if (!isValidEmail(normalized)) {
      return NextResponse.json({ message: "Invalid email format." }, { status: 400 });
    }

    // One document per address: repeat sign-ups are a no-op.
    await writeClient.createIfNotExists({
      _id: emailDocumentId("subscriber", normalized),
      _type: "subscriber",
      email: normalized,
    });

    const transporter = createGmailTransport();
    if (transporter) {
      try {
        await transporter.sendMail({
          from: process.env.GMAIL_USER,
          to: NOTIFY_ADDRESS,
          subject: `New Brochure Sign-Up`,
          text: `${normalized} has signed up for the pricing brochure.`,
          replyTo: normalized,
        });
      } catch (emailError) {
        console.error("Error sending notification email:", emailError);
      }
    }

    return NextResponse.json({ message: "Email saved successfully!" }, { status: 200 });
  } catch (error) {
    console.error("Error saving email to Sanity:", error);
    return NextResponse.json({ message: "Failed to save email." }, { status: 500 });
  }
}
