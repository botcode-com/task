import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { verifyAdminSession, SESSION_COOKIE } from "@/lib/session";

const PAGE_SIZE = 50;

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const adminId = verifyAdminSession(token);
  if (!adminId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const pageParam = req.nextUrl.searchParams.get("page");
  const page = Math.max(0, parseInt(pageParam ?? "0", 10) || 0);
  const from = page * PAGE_SIZE;

  const { data: appointments, error } = await supabaseAdmin
    .from("appointments")
    .select("id, status, created_at, patients(name), doctors(name, specialty), slots(start_time, end_time)")
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE); // fetch PAGE_SIZE + 1 to determine hasMore

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const hasMore = (appointments?.length ?? 0) > PAGE_SIZE;
  const pageData = hasMore ? appointments!.slice(0, PAGE_SIZE) : (appointments ?? []);

  return NextResponse.json({ appointments: pageData, page, hasMore });
}
