import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  STAFF_STATUSES,
  type StaffStatus,
  addStaffMember,
  bulkUpdateStaffSheet,
  listStaff,
  removeStaffMember,
  reorderStaffMembers,
  updateStaffMember,
} from "@/lib/staff-store";

function parseStatus(value: unknown): StaffStatus | undefined {
  if (typeof value !== "string") return undefined;
  return STAFF_STATUSES.includes(value as StaffStatus)
    ? (value as StaffStatus)
    : undefined;
}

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
      email?: unknown;
      phone?: unknown;
      role?: unknown;
      status?: unknown;
      activeDays?: unknown;
      referenceNote?: unknown;
      photo?: unknown;
    };

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : undefined;
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const role = typeof body.role === "string" ? body.role.trim() : "";
    const status = parseStatus(body.status) ?? "Available";
    const activeDays =
      typeof body.activeDays === "number" ? body.activeDays : undefined;
    const referenceNote =
      typeof body.referenceNote === "string"
        ? body.referenceNote.trim()
        : undefined;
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
      email,
      phone,
      role,
      status,
      activeDays,
      referenceNote,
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
      email?: unknown;
      phone?: unknown;
      role?: unknown;
      status?: unknown;
      activeDays?: unknown;
      referenceNote?: unknown;
      photo?: unknown;
    };

    const id = typeof body.id === "string" ? body.id.trim() : "";
    const hasName = body.name !== undefined;
    const hasEmail = body.email !== undefined;
    const hasPhone = body.phone !== undefined;
    const hasRole = body.role !== undefined;
    const hasPhoto = body.photo !== undefined;
    const status = parseStatus(body.status);
    const activeDays =
      typeof body.activeDays === "number" ? body.activeDays : undefined;
    const referenceNote =
      typeof body.referenceNote === "string" ? body.referenceNote : undefined;

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : undefined;
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const role = typeof body.role === "string" ? body.role.trim() : "";
    const photo = typeof body.photo === "string" ? body.photo.trim() : "";

    const isPartialUpdate =
      Boolean(id) &&
      (Boolean(status) || activeDays !== undefined || referenceNote !== undefined) &&
      !hasName &&
      !hasEmail &&
      !hasPhone &&
      !hasRole &&
      !hasPhoto;

    if (!id || (!isPartialUpdate && (!name || !phone || !role))) {
      return NextResponse.json(
        { error: "ID, name, phone number, and role are all required." },
        { status: 400 }
      );
    }

    if (hasPhoto && photo) {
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

    const member = await updateStaffMember(
      id,
      isPartialUpdate
        ? { status, activeDays, referenceNote }
        : {
            name,
            email,
            phone,
            role,
            status,
            activeDays,
            referenceNote,
            photo: photo || undefined,
          }
    );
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
    const body = (await request.json()) as {
      orderedIds?: unknown;
      sheetRows?: unknown;
    };

    if (Array.isArray(body.sheetRows)) {
      const parsedRows = body.sheetRows
        .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === "object")
        .map((row) => ({
          id: typeof row.id === "string" ? row.id.trim() : "",
          email: typeof row.email === "string" ? row.email : undefined,
          phone: typeof row.phone === "string" ? row.phone : undefined,
          status: parseStatus(row.status),
          activeDays:
            typeof row.activeDays === "number" ? row.activeDays : undefined,
          referenceNote:
            typeof row.referenceNote === "string" ? row.referenceNote : undefined,
        }))
        .filter((row) => Boolean(row.id));

      const staff = await bulkUpdateStaffSheet(parsedRows);
      return NextResponse.json({ staff });
    }

    if (
      !Array.isArray(body.orderedIds) ||
      !body.orderedIds.every((id) => typeof id === "string")
    ) {
      return NextResponse.json(
        { error: "orderedIds or sheetRows is required." },
        { status: 400 }
      );
    }

    const staff = await reorderStaffMembers(body.orderedIds);
    return NextResponse.json({ staff });
  } catch {
    return NextResponse.json(
      { error: "Failed to update staff records." },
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
