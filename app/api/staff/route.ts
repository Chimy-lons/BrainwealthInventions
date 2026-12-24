import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  addStaffMember,
  listStaff,
  removeStaffMember,
  reorderStaffMembers,
  updateStaffMember,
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
      photo?: unknown;
    };

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const role = typeof body.role === "string" ? body.role.trim() : "";
    const photo = typeof body.photo === "string" ? body.photo.trim() : "";

    if (!name || !phone || !role) {
      return NextResponse.json(
        { error: "Name, phone number, and role are all required." },
        { status: 400 }
      );
    }

    if (photo) {
      const isDataImage = photo.startsWith("data:image/");
      const isHttpUrl =
        photo.startsWith("https://") ||
        photo.startsWith("http://") ||
        photo.startsWith("/");
      if (!isDataImage && !isHttpUrl) {
        return NextResponse.json(
          { error: "Photo must be an uploaded image or valid image URL." },
          { status: 400 }
        );
      }
      if (photo.length > 750_000) {
        return NextResponse.json(
          { error: "Photo is too large. Please choose a smaller image." },
          { status: 400 }
        );
      }
    }

    const member = await addStaffMember({
      name,
      phone,
      role,
      photo: photo || undefined,
    });
    return NextResponse.json({ member }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to add staff member." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      id?: unknown;
      name?: unknown;
      phone?: unknown;
      role?: unknown;
      photo?: unknown;
    };

    const id = typeof body.id === "string" ? body.id.trim() : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const role = typeof body.role === "string" ? body.role.trim() : "";
    const photo = typeof body.photo === "string" ? body.photo.trim() : "";

    if (!id || !name || !phone || !role) {
      return NextResponse.json(
        { error: "ID, name, phone number, and role are all required." },
        { status: 400 }
      );
    }

    if (photo) {
      const isDataImage = photo.startsWith("data:image/");
      const isHttpUrl =
        photo.startsWith("https://") ||
        photo.startsWith("http://") ||
        photo.startsWith("/");
      if (!isDataImage && !isHttpUrl) {
        return NextResponse.json(
          { error: "Photo must be an uploaded image or valid image URL." },
          { status: 400 }
        );
      }
      if (photo.length > 750_000) {
        return NextResponse.json(
          { error: "Photo is too large. Please choose a smaller image." },
          { status: 400 }
        );
      }
    }

    const member = await updateStaffMember(id, {
      name,
      phone,
      role,
      photo: photo || undefined,
    });
    if (!member) {
      return NextResponse.json(
        { error: "Staff member not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ member });
  } catch {
    return NextResponse.json(
      { error: "Failed to update staff member." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { orderedIds?: unknown };
    if (
      !Array.isArray(body.orderedIds) ||
      !body.orderedIds.every((id) => typeof id === "string")
    ) {
      return NextResponse.json(
        { error: "orderedIds must be an array of staff IDs." },
        { status: 400 }
      );
    }

    const staff = await reorderStaffMembers(body.orderedIds);
    return NextResponse.json({ staff });
  } catch {
    return NextResponse.json(
      { error: "Failed to reorder staff members." },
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
