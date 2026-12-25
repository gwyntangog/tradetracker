import "server-only";

import { randomUUID } from "node:crypto";
import { getDb } from "./db";
import { findUserByEmail, findUserByUsername, usernameError } from "./users";

export type FriendPerson = {
  id: string;
  email: string;
  displayName: string | null;
};

export type FriendRequest = {
  id: string;
  person: FriendPerson;
  createdAt: string;
};

type UserRow = {
  id: string;
  email: string;
  display_name: string | null;
};

type FriendshipRow = {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: "pending" | "accepted";
  created_at: string;
};

function toPerson(row: UserRow): FriendPerson {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
  };
}

export function personLabel(person: FriendPerson) {
  return person.displayName?.trim() || person.email;
}

function getUser(userId: string) {
  return getDb()
    .prepare(`SELECT id, email, display_name FROM users WHERE id = ?`)
    .get(userId) as UserRow | undefined;
}

function findFriendship(userId: string, otherId: string) {
  return getDb()
    .prepare(
      `SELECT id, requester_id, addressee_id, status, created_at
       FROM friendships
       WHERE (requester_id = ? AND addressee_id = ?)
          OR (requester_id = ? AND addressee_id = ?)
       LIMIT 1`,
    )
    .get(userId, otherId, otherId, userId) as FriendshipRow | undefined;
}

export function areFriends(userId: string, otherId: string) {
  const row = findFriendship(userId, otherId);
  return row?.status === "accepted";
}

export function listFriends(userId: string) {
  const rows = getDb()
    .prepare(
      `SELECT users.id, users.email, users.display_name
       FROM friendships
       JOIN users ON users.id = CASE
         WHEN friendships.requester_id = ? THEN friendships.addressee_id
         ELSE friendships.requester_id
       END
       WHERE friendships.status = 'accepted'
         AND (friendships.requester_id = ? OR friendships.addressee_id = ?)
       ORDER BY COALESCE(users.display_name, users.email) COLLATE NOCASE`,
    )
    .all(userId, userId, userId) as UserRow[];

  return rows.map(toPerson);
}

export function listIncomingRequests(userId: string) {
  const rows = getDb()
    .prepare(
      `SELECT friendships.id, friendships.created_at, users.id AS person_id,
              users.email, users.display_name
       FROM friendships
       JOIN users ON users.id = friendships.requester_id
       WHERE friendships.addressee_id = ? AND friendships.status = 'pending'
       ORDER BY friendships.created_at DESC`,
    )
    .all(userId) as {
    id: string;
    created_at: string;
    person_id: string;
    email: string;
    display_name: string | null;
  }[];

  return rows.map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    person: {
      id: row.person_id,
      email: row.email,
      displayName: row.display_name,
    },
  }));
}

export function listOutgoingRequests(userId: string) {
  const rows = getDb()
    .prepare(
      `SELECT friendships.id, friendships.created_at, users.id AS person_id,
              users.email, users.display_name
       FROM friendships
       JOIN users ON users.id = friendships.addressee_id
       WHERE friendships.requester_id = ? AND friendships.status = 'pending'
       ORDER BY friendships.created_at DESC`,
    )
    .all(userId) as {
    id: string;
    created_at: string;
    person_id: string;
    email: string;
    display_name: string | null;
  }[];

  return rows.map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    person: {
      id: row.person_id,
      email: row.email,
      displayName: row.display_name,
    },
  }));
}

export function sendFriendRequest(userId: string, query: string) {
  const trimmed = query.trim();
  if (!trimmed) return "Enter a username or email.";

  const other = trimmed.includes("@")
    ? findUserByEmail(trimmed.toLowerCase())
    : findUserByUsername(trimmed);
  if (!other) {
    return trimmed.includes("@")
      ? "No account uses that email."
      : "No account uses that username.";
  }
  if (other.id === userId) return "You cannot add yourself.";

  const existing = findFriendship(userId, other.id);
  if (existing?.status === "accepted") return "You are already friends.";
  if (existing?.status === "pending" && existing.requester_id === userId) {
    return "Friend request already sent.";
  }
  if (existing?.status === "pending" && existing.addressee_id === userId) {
    getDb()
      .prepare(`UPDATE friendships SET status = 'accepted' WHERE id = ?`)
      .run(existing.id);
    return null;
  }

  getDb()
    .prepare(
      `INSERT INTO friendships (id, requester_id, addressee_id, status, created_at)
       VALUES (?, ?, ?, 'pending', ?)`,
    )
    .run(randomUUID(), userId, other.id, new Date().toISOString());
  return null;
}

export function acceptFriendRequest(userId: string, requestId: string) {
  const row = getDb()
    .prepare(
      `SELECT id FROM friendships
       WHERE id = ? AND addressee_id = ? AND status = 'pending'`,
    )
    .get(requestId, userId) as { id: string } | undefined;
  if (!row) throw new Error("Friend request not found.");

  getDb()
    .prepare(`UPDATE friendships SET status = 'accepted' WHERE id = ?`)
    .run(requestId);
}

export function declineFriendRequest(userId: string, requestId: string) {
  getDb()
    .prepare(
      `DELETE FROM friendships
       WHERE id = ? AND status = 'pending'
         AND (addressee_id = ? OR requester_id = ?)`,
    )
    .run(requestId, userId, userId);
}

export function removeFriend(userId: string, otherId: string) {
  getDb()
    .prepare(
      `DELETE FROM friendships
       WHERE status = 'accepted'
         AND (
           (requester_id = ? AND addressee_id = ?)
           OR (requester_id = ? AND addressee_id = ?)
         )`,
    )
    .run(userId, otherId, otherId, userId);
}

export function getFriendProfile(userId: string, friendId: string) {
  if (!areFriends(userId, friendId)) return null;
  const row = getUser(friendId);
  return row ? toPerson(row) : null;
}

export function setDisplayName(userId: string, displayName: string) {
  const trimmed = displayName.trim();
  const invalid = usernameError(trimmed);
  if (invalid) return invalid;

  const taken = findUserByUsername(trimmed);
  if (taken && taken.id !== userId) return "That username is already taken.";

  getDb()
    .prepare(`UPDATE users SET display_name = ? WHERE id = ?`)
    .run(trimmed, userId);
  return null;
}
