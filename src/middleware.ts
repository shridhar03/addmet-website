import { NextResponse, type NextRequest } from "next/server";

/**
 * Sends visitors without an admin session cookie to the sign-in page.
 * This is only a convenience: the real check (valid session that passed 2FA)
 * runs on the server in requireAdmin() for every admin page, action and route.
 */
export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === "/admin/login" || path === "/admin/signout" || path === "/admin/setup") return NextResponse.next();
  if (!request.cookies.get("am_admin")) {
    const login = new URL("/admin/login", request.url);
    if (path !== "/admin") login.searchParams.set("next", path);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
