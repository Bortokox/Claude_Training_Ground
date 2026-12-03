import { NextResponse, type NextRequest } from "next/server";
import { LOGIN_ROUTE, SESSION_COOKIE, getLoginPath, verifySessionToken } from "@/lib/auth";

// Hides the admin panel from visitors:
// - the login form is only reachable at the secret ADMIN_LOGIN_PATH
// - every /admin URL answers 404 unless you are logged in
// Admin pages, server actions and the upload API also check the session themselves.
export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname.replace(/\/+$/, "") || "/";
  const loginPath = getLoginPath();

  if (path === loginPath) {
    return loginPath === LOGIN_ROUTE ? NextResponse.next() : NextResponse.rewrite(new URL(LOGIN_ROUTE, request.url));
  }

  if (path === "/admin" || path.startsWith("/admin/")) {
    const loggedIn = verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
    // The real login route is never served directly when a secret path is set.
    if (!loggedIn || path === LOGIN_ROUTE) return notFound(request);
  }

  return NextResponse.next();
}

function notFound(request: NextRequest) {
  // Rewriting to a route that doesn't exist renders the normal 404 page.
  return NextResponse.rewrite(new URL("/__not-found", request.url), { status: 404 });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|uploads/|api/).*)"],
};
