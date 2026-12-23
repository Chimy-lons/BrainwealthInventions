import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { deleteStaff, updateStaff } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json(
      { error: "Unauthorized. Admin access required." },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;
    const body = await req.json();

    const updated = await updateStaff(id, {
      name: typeof body.name === "string" ? body.name : undefined,
      role: typeof body.role === "string" ? body.role : undefined,
      department:
        typeof body.department === "string" ? body.department : undefined,
      photoUrl: typeof body.photoUrl === "string" ? body.photoUrl : undefined,
      biography:
        typeof body.biography === "string" ? body.biography : undefined,
      responsibilities: Array.isArray(body.responsibilities)
        ? body.responsibilities.filter((r: unknown) => typeof r === "string")
        : undefined,
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Staff member not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ member: updated }, { status: 200 });
  } catch (error) {
    console.error("Failed to update staff member:", error);
    return NextResponse.json(
      { error: "Failed to update staff member." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json(
      { error: "Unauthorized. Admin access required." },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;
    const deleted = await deleteStaff(id);

    if (!deleted) {
      return NextResponse.json(
        { error: "Staff member not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Failed to delete staff member:", error);
    return NextResponse.json(
      { error: "Failed to delete staff member." },
      { status: 500 }
    );
  }
}
