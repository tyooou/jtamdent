import { NextRequest, NextResponse } from "next/server";
import { createGmailTransport, isValidEmail, NOTIFY_ADDRESS } from "@/lib/email";

export async function POST(request: NextRequest) {
  try {
    const { name, email, message } = await request.json();

    if (!name || !email || !message) {
      return NextResponse.json(
        { message: "All fields are required." },
        { status: 400 }
      );
    }

    // Nodemailer drops an invalid Reply-To silently, which would leave no way to answer the message.
    if (typeof email !== "string" || !isValidEmail(email.trim())) {
      return NextResponse.json({ message: "Invalid email format." }, { status: 400 });
    }

    const transporter = createGmailTransport();
    if (!transporter) {
      console.error("Missing GMAIL_USER or GMAIL_PASS environment variables");
      return NextResponse.json(
        { message: "Email configuration is incomplete. Contact administrator." },
        { status: 500 }
      );
    }

    await transporter.sendMail({
      from: process.env.GMAIL_USER,
      to: NOTIFY_ADDRESS,
      subject: `New Contact Form Submission from ${name}`,
      text: `Name: ${name}\nEmail: ${email}\nMessage: ${message}`,
      replyTo: email,
    });

    return NextResponse.json(
      { message: "Message sent successfully!" },
      { status: 200 }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Error sending email:", errorMessage);
    return NextResponse.json(
      { message: `Failed to send message: ${errorMessage}` },
      { status: 500 }
    );
  }
}
