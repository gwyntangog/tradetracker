import "server-only";

import { randomUUID } from "node:crypto";
import { getDb } from "./db";

type UserRecord = {
  id: string;
  email: string;
  password_hash: string | null;
  google_id: string | null;
};

export function normalizeUsername(username: string) {
  return username.trim();
}

export function usernameError(username: string) {
  const value = normalizeUsername(username);
  if (!value) return "Choose a username.";
  if (!/^[A-Za-z0-9_]{3,20}$/.test(value)) {
    return "Usernames must be 3 to 20 letters, numbers, or underscores.";
  }
  return null;
}

export function findUserByEmail(email: string) {
  return getDb()
    .prepare(
      `SELECT id, email, password_hash, google_id FROM users WHERE email = ?`,
    )
    .get(email) as UserRecord | undefined;
}

export function findUserByUsername(username: string) {
  return getDb()
    .prepare(
      `SELECT id, email, password_hash, google_id FROM users
       WHERE display_name = ? COLLATE NOCASE`,
    )
    .get(normalizeUsername(username)) as UserRecord | undefined;
}

export function findUserByGoogleId(googleId: string) {
  return getDb()
    .prepare(
      `SELECT id, email, password_hash, google_id FROM users WHERE google_id = ?`,
    )
    .get(googleId) as UserRecord | undefined;
}

export function createPasswordUser(
  email: string,
  passwordHash: string,
  username: string,
) {
  const id = randomUUID();
  getDb()
    .prepare(
      `INSERT INTO users (id, email, password_hash, display_name, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(id, email, passwordHash, normalizeUsername(username), new Date().toISOString());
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
