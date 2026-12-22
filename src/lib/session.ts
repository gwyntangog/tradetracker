import "server-only";

import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "./db";

export const SESSION_COOKIE = "tradetracker_session";
const SESSION_DAYS = 14;

type SessionRow = {
  user_id: string;
  expires_at: string;
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function expiryDate() {
  return new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
}

export function sessionCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  };
}

export function createSessionRecord(userId: string) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = expiryDate();
  const db = getDb();

  db.prepare(
    `INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(
    randomUUID(),
    userId,
    hashToken(token),
    expiresAt.toISOString(),
    new Date().toISOString(),
  );

  return { token, expiresAt };
}

export async function createSession(userId: string) {
  const { token, expiresAt } = createSessionRecord(userId);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, sessionCookieOptions(expiresAt));
}

export async function getSessionUserId() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const db = getDb();
  const row = db
    .prepare(
      `SELECT user_id, expires_at FROM sessions WHERE token_hash = ?`,
    )
    .get(hashToken(token)) as SessionRow | undefined;

  if (!row) return null;

  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(hashToken(token));
    return null;
  }

  return row.user_id;
}

export async function deleteSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    getDb()
      .prepare(`DELETE FROM sessions WHERE token_hash = ?`)
      .run(hashToken(token));
  }
  cookieStore.delete(SESSION_COOKIE);
}
