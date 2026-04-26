import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";

export async function POST(req: NextRequest) {
  const { email, password } = await req.json();
  if (!email || !password)
    return NextResponse.json({ error: "Email and password are required" }, { status: 400 });

  const { data: admin } = await supabaseAdmin
    .from("system_admins")
    .select("id, email")
    .eq("email", email)
    .eq("password", password)
    .single();
  if (!admin) return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });

  const res = NextResponse.json({ success: true });
  res.cookies.set("admin_session", admin.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  return res;
}
