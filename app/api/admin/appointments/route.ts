import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";

export async function GET(req: NextRequest) {
  const adminId = req.cookies.get("admin_session")?.value;
  if (!adminId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: admin } = await supabaseAdmin
    .from("system_admins")
    .select("id")
    .eq("id", adminId)
    .single();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: appointments } = await supabaseAdmin
    .from("appointments")
    .select("id, status, created_at, patients(name), doctors(name, specialty), slots(start_time, end_time)")
    .order("created_at", { ascending: false });

  return NextResponse.json({ appointments: appointments ?? [] });
}
