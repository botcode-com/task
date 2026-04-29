import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/auth-utils";

export async function GET(req: NextRequest) {
  try {
    const adminSessionCookie = req.cookies.get("admin_session")?.value;

    if (!adminSessionCookie) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify the session exists and get admin details
    const supabase = createAdminClient();
    const { data: admin } = await supabase
      .from("system_admins")
      .select("id, email")
      .eq("id", adminSessionCookie)
      .maybeSingle();

    if (!admin) {
      return NextResponse.json({ error: "Invalid session" }, { status: 401 });
    }

    return NextResponse.json({ id: admin.id, email: admin.email }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
