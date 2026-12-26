import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { isAdminAuthenticated } from "@/lib/auth";
import { listStaff } from "@/lib/staff-store";

export async function POST(request: Request) {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      id?: unknown;
      email?: unknown;
      status?: unknown;
      activeDays?: unknown;
      referenceNote?: unknown;
    };
    const id = typeof body.id === "string" ? body.id.trim() : "";
    if (!id) {
      return NextResponse.json(
        { error: "Staff ID is required." },
        { status: 400 }
      );
    }

    const staff = await listStaff();
    const member = staff.find((item) => item.id === id);
    if (!member) {
      return NextResponse.json(
        { error: "Staff member not found." },
        { status: 404 }
      );
    }

    const targetEmail =
      (typeof body.email === "string" ? body.email.trim() : "") ||
      member.email?.trim() ||
      "";

    if (!targetEmail) {
      return NextResponse.json(
        { error: `Please enter an email address for ${member.name} first.` },
        { status: 400 }
      );
    }

    const status =
      (typeof body.status === "string" ? body.status.trim() : "") ||
      member.status ||
      "Available";
    const activeDays =
      typeof body.activeDays === "number"
        ? body.activeDays
        : (member.activeDays ?? 5);
    const referenceNote =
      (typeof body.referenceNote === "string"
        ? body.referenceNote.trim()
        : "") ||
      member.referenceNote?.trim() ||
      "No additional reference note attached.";

    const subject = `BrainwealthInventions — Staff Status & Leave Notice (${status})`;
    const textBody = [
      `Hello ${member.name},`,
      "",
      `This is an official update regarding your current work status at BrainwealthInventions.`,
      "",
      `Role: ${member.role}`,
      `Status: ${status}`,
      `Active Work Days (Mon–Fri): ${activeDays} / 5`,
      `Reference Letter / Note: ${referenceNote}`,
      "",
      `If you have any questions, please reply to this email.`,
      "",
      `Best regards,`,
      `BrainwealthInventions Administration`,
    ].join("\n");

    const gmailUser = process.env.GMAIL_USER?.trim();
    const gmailAppPassword = process.env.GMAIL_APP_PASSWORD?.trim();

    if (gmailUser && gmailAppPassword) {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: gmailUser,
          pass: gmailAppPassword,
        },
      });

      await transporter.sendMail({
        from: `BrainwealthInventions <${gmailUser}>`,
        to: targetEmail,
        subject,
        text: textBody,
      });

      return NextResponse.json({
        mode: "sent",
        to: targetEmail,
        subject,
        body: textBody,
      });
    }

    const resendApiKey = process.env.RESEND_API_KEY?.trim();
    const resendFrom =
      process.env.RESEND_FROM_EMAIL?.trim() ||
      "BrainwealthInventions <onboarding@resend.dev>";

    if (resendApiKey) {
      const emailRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [targetEmail],
          subject,
          text: textBody,
        }),
      });

      if (!emailRes.ok) {
        const errText = await emailRes.text();
        return NextResponse.json(
          { error: `Email provider error: ${errText}` },
          { status: 502 }
        );
      }

      return NextResponse.json({
        mode: "sent",
        to: targetEmail,
        subject,
        body: textBody,
      });
    }

    const mailtoUrl = `mailto:${encodeURIComponent(
      targetEmail
    )}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
      textBody
    )}`;

    const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
      targetEmail
    )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(textBody)}`;

    return NextResponse.json({
      mode: "draft",
      to: targetEmail,
      subject,
      body: textBody,
      mailtoUrl,
      gmailComposeUrl,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to send staff email.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
