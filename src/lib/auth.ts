import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { getDb } from "./db";
import { getSessionUserId } from "./session";

export type SafeUser = {
  id: string;
  email: string;
};

type UserRow = {
  id: string;
  email: string;
};

export const getCurrentUser = cache(async (): Promise<SafeUser | null> => {
  const userId = await getSessionUserId();
  if (!userId) return null;

  const row = getDb()
    .prepare(`SELECT id, email FROM users WHERE id = ?`)
    .get(userId) as UserRow | undefined;

  if (!row) return null;
  return { id: row.id, email: row.email };
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
