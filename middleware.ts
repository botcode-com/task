import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  // Protect admin routes
  if (req.nextUrl.pathname.startsWith("/admin")) {
    const adminSessionCookie = req.cookies.get("admin_session");

    // If no session cookie, redirect to login
    if (!adminSessionCookie) {
      return NextResponse.redirect(new URL("/admin/login", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
