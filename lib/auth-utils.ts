import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export function extractBearerToken(req: NextRequest): string | null {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }
  return authHeader.substring(7);
}

export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

export async function verifyUserAuth(token: string) {
  const supabase = createAdminClient();
  const { data: { user }, error } = await supabase.auth.getUser(token);
  return { user, error };
}

export function unauthorizedResponse() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export function forbiddenResponse() {
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

export function badRequestResponse(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

export function notFoundResponse(message: string = "Not found") {
  return NextResponse.json({ error: message }, { status: 404 });
}

export function conflictResponse(error: string) {
  return NextResponse.json({ error }, { status: 409 });
}

export function errorResponse(error: string, status: number = 500) {
  return NextResponse.json({ error }, { status });
}
