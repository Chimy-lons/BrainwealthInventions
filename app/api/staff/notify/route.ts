import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { listStaff } from "@/lib/staff-store";

export async function POST(request: Request) {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { id?: unknown };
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

    if (!member.email) {
      return NextResponse.json(
        { error: `No email address is saved for ${member.name}.` },
        { status: 400 }
      );
    }

    const status = member.status ?? "Available";
    const activeDays = member.activeDays ?? 5;
    const referenceNote =
      member.referenceNote?.trim() || "No additional reference note attached.";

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

    const resendApiKey = process.env.RESEND_API_KEY;
    const resendFrom =
      process.env.RESEND_FROM_EMAIL || "BrainwealthInventions <onboarding@resend.dev>";

    if (resendApiKey) {
      const emailRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [member.email],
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
        to: member.email,
        subject,
        body: textBody,
      });
    }

    const mailtoUrl = `mailto:${encodeURIComponent(
      member.email
    )}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
      textBody
    )}`;

    return NextResponse.json({
      mode: "mailto",
      to: member.email,
      subject,
      body: textBody,
      mailtoUrl,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to prepare staff email." },
      { status: 500 }
    );
  }
}
