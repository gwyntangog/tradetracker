import "server-only";

import { randomUUID } from "node:crypto";
import { getDb } from "./db";

type UserRecord = {
  id: string;
  email: string;
  password_hash: string | null;
  google_id: string | null;
};

export function findUserByEmail(email: string) {
  return getDb()
    .prepare(
      `SELECT id, email, password_hash, google_id FROM users WHERE email = ?`,
    )
    .get(email) as UserRecord | undefined;
}

export function findUserByGoogleId(googleId: string) {
  return getDb()
    .prepare(
      `SELECT id, email, password_hash, google_id FROM users WHERE google_id = ?`,
    )
    .get(googleId) as UserRecord | undefined;
}

export function createPasswordUser(email: string, passwordHash: string) {
  const id = randomUUID();
  getDb()
    .prepare(
      `INSERT INTO users (id, email, password_hash, created_at)
       VALUES (?, ?, ?, ?)`,
    )
    .run(id, email, passwordHash, new Date().toISOString());
  return id;
}

export function findOrCreateGoogleUser(googleId: string, email: string) {
  const byGoogle = findUserByGoogleId(googleId);
  if (byGoogle) return byGoogle.id;

  const byEmail = findUserByEmail(email);
  if (byEmail) {
    getDb()
      .prepare(`UPDATE users SET google_id = ? WHERE id = ?`)
      .run(googleId, byEmail.id);
    return byEmail.id;
  }

  const id = randomUUID();
  getDb()
    .prepare(
      `INSERT INTO users (id, email, google_id, created_at)
       VALUES (?, ?, ?, ?)`,
    )
    .run(id, email, googleId, new Date().toISOString());
  return id;
}
