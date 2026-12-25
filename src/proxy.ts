import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE = "tradetracker_session";
const PUBLIC_PATHS = new Set(["/login", "/signup"]);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);
  const isPublic =
    PUBLIC_PATHS.has(pathname) || pathname.startsWith("/api/auth/google");

  if (!hasSession && pathname.startsWith("/api/") && !isPublic) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!hasSession && !isPublic) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (hasSession && PUBLIC_PATHS.has(pathname)) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|logo.png|moonball.png|login.webp).*)"],
};
