import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  GOOGLE_OAUTH_COOKIE,
  appUrl,
  decodeOAuthCookie,
  exchangeGoogleCode,
  fetchGoogleProfile,
  isGoogleConfigured,
} from "@/lib/google";
import {
  SESSION_COOKIE,
  createSessionRecord,
  sessionCookieOptions,
} from "@/lib/session";
import { findOrCreateGoogleUser } from "@/lib/users";

function loginError(code: string) {
  const response = NextResponse.redirect(new URL(`/login?error=${code}`, appUrl()));
  response.cookies.delete(GOOGLE_OAUTH_COOKIE);
  return response;
}

export async function GET(request: NextRequest) {
  if (!isGoogleConfigured()) {
    return loginError("google_unconfigured");
  }

  const url = request.nextUrl;
  if (url.searchParams.get("error")) {
    return loginError("google_denied");
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const stored = decodeOAuthCookie(request.cookies.get(GOOGLE_OAUTH_COOKIE)?.value);

  if (!code || !state || !stored || stored.state !== state) {
    return loginError("google_failed");
  }

  try {
    const tokens = await exchangeGoogleCode(code, stored.verifier);
    if (!tokens.access_token) {
      return loginError("google_failed");
    }

    const profile = await fetchGoogleProfile(tokens.access_token);
    const userId = findOrCreateGoogleUser(profile.sub, profile.email);
    const { token, expiresAt } = createSessionRecord(userId);

    const response = NextResponse.redirect(new URL("/", appUrl()));
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(expiresAt));
    response.cookies.delete(GOOGLE_OAUTH_COOKIE);
    return response;
  } catch {
    return loginError("google_failed");
  }
}
