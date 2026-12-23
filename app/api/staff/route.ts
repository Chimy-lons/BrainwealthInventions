import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  addStaffMember,
  listStaff,
  removeStaffMember,
} from "@/lib/staff-store";

export async function GET() {
  try {
    const staff = await listStaff();
    return NextResponse.json({ staff });
  } catch {
    return NextResponse.json(
      { error: "Failed to load staff directory." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      name?: unknown;
      phone?: unknown;
      role?: unknown;
      bio?: unknown;
    };

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const role = typeof body.role === "string" ? body.role.trim() : "";
    const bio = typeof body.bio === "string" ? body.bio.trim() : "";

    if (!name || !phone || !role || !bio) {
      return NextResponse.json(
        { error: "Name, phone number, role, and bio are all required." },
        { status: 400 }
      );
    }

    const member = await addStaffMember({ name, phone, role, bio });
    return NextResponse.json({ member }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to add staff member." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim();

    if (!id) {
      return NextResponse.json(
        { error: "Staff ID is required." },
        { status: 400 }
      );
    }

    const removed = await removeStaffMember(id);
    if (!removed) {
      return NextResponse.json(
        { error: "Staff member not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ removed: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to remove staff member." },
      { status: 500 }
    );
  }
}
