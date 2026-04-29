import { NextRequest, NextResponse } from "next/server";
import { badRequestResponse, unauthorizedResponse } from "@/lib/auth-utils";
import { validateAdminLogin } from "@/lib/validators/admin.validator";
import { adminService } from "@/lib/services/admin.service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = validateAdminLogin(body);

    const admin = await adminService.loginAdmin(email, password);

    const res = NextResponse.json({ success: true, admin });
    res.cookies.set("admin_session", admin.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 8,
    });
    return res;
  } catch (error: any) {
    console.error("Error logging in admin:", error);

    if (error.message.includes("required")) {
      return badRequestResponse(error.message);
    }

    if (error.message.includes("Invalid")) {
      return unauthorizedResponse();
    }

    return unauthorizedResponse();
  }
}
