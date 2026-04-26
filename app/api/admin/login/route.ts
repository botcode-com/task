import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { supabaseAdmin } from "@/lib/supabase-server";
import { createAdminSession, SESSION_COOKIE, COOKIE_OPTIONS } from "@/lib/session";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid or missing JSON body" }, { status: 400 });
  }

  const { email, password } = body as Record<string, unknown>;
  if (!email || !password)
    return NextResponse.json({ error: "Email and password are required" }, { status: 400 });

  const { data: admin } = await supabaseAdmin
    .from("system_admins")
    .select("id, email, password")
    .eq("email", email)
    .single();

  const valid = admin && (await bcrypt.compare(password as string, admin.password));
  if (!valid) return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });

  const token = createAdminSession(admin.id);
  const res = NextResponse.json({ success: true });
  res.cookies.set(SESSION_COOKIE, token, { ...COOKIE_OPTIONS, maxAge: 60 * 60 * 8 });
  return res;
}
