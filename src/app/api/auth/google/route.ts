import { NextResponse } from "next/server";
import {
  GOOGLE_OAUTH_COOKIE,
  appUrl,
  createPkcePair,
  encodeOAuthCookie,
  googleAuthUrl,
  isGoogleConfigured,
} from "@/lib/google";

export async function GET() {
  if (!isGoogleConfigured()) {
    return NextResponse.redirect(new URL("/login?error=google_unconfigured", appUrl()));
  }

  const { verifier, challenge, state } = createPkcePair();
  const response = NextResponse.redirect(googleAuthUrl(state, challenge));
  response.cookies.set(GOOGLE_OAUTH_COOKIE, encodeOAuthCookie({ state, verifier }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 10,
  });
  return response;
}
