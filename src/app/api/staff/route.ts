import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { createStaff, getAllStaff } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const staff = await getAllStaff();
    return NextResponse.json({ staff }, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch staff:", error);
    return NextResponse.json(
      { error: "Failed to load staff directory." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json(
      { error: "Unauthorized. Admin access required." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const role = typeof body.role === "string" ? body.role.trim() : "";
    const department =
      typeof body.department === "string" ? body.department.trim() : "";
    const photoUrl =
      typeof body.photoUrl === "string" ? body.photoUrl.trim() : "";
    const biography =
      typeof body.biography === "string" ? body.biography.trim() : "";
    const responsibilities = Array.isArray(body.responsibilities)
      ? body.responsibilities.filter((r: unknown) => typeof r === "string")
      : [];

    if (!name || !role || !biography) {
      return NextResponse.json(
        { error: "Name, role, and biography are required." },
        { status: 400 }
      );
    }

    const member = await createStaff({
      name,
      role,
      department: department || "General",
      photoUrl,
      biography,
      responsibilities,
    });

    return NextResponse.json({ member }, { status: 201 });
  } catch (error) {
    console.error("Failed to create staff member:", error);
    return NextResponse.json(
      { error: "Failed to create staff member." },
      { status: 500 }
    );
  }
}
