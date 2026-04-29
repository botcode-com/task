import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { supabaseAdmin } from "@/lib/supabase-server";
import { createAdminSession, SESSION_COOKIE, COOKIE_OPTIONS } from "@/lib/session";

// Pre-computed bcrypt hash used only for constant-time comparison when admin is not found
const DUMMY_HASH = "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid or missing JSON body" }, { status: 400 });
  }

  if (typeof body !== "object" || body === null || Array.isArray(body))
    return NextResponse.json({ error: "Invalid or missing JSON body" }, { status: 400 });

  const { email, password } = body as Record<string, unknown>;
  if (!email || !password)
    return NextResponse.json({ error: "Email and password are required" }, { status: 400 });

  const { data: admin } = await supabaseAdmin
    .from("system_admins")
    .select("id, email, password")
    .eq("email", email)
    .single();

  // Always run bcrypt.compare to prevent timing-based user enumeration
  const hashToCompare = admin ? admin.password : DUMMY_HASH;
  const matched = await bcrypt.compare(password as string, hashToCompare);
  const valid = admin && matched;
  if (!valid) return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });

  const token = createAdminSession(admin.id);
  const res = NextResponse.json({ success: true });
  res.cookies.set(SESSION_COOKIE, token, { ...COOKIE_OPTIONS, maxAge: 60 * 60 * 8 });
  return res;
}
