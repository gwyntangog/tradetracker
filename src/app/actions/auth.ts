"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { createSession, deleteSession } from "@/lib/session";
import {
  createPasswordUser,
  findUserByEmail,
  findUserByUsername,
  usernameError,
} from "@/lib/users";

export type AuthFormState = {
  error?: string;
};

function readCredentials(formData: FormData) {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  return { email, password };
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function signup(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { email, password } = readCredentials(formData);
  const username = String(formData.get("username") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const invalidUsername = usernameError(username);

  if (invalidUsername) {
    return { error: invalidUsername };
  }
  if (findUserByUsername(username)) {
    return { error: "That username is already taken." };
  }
  if (!isValidEmail(email)) {
    return { error: "Enter a valid email address." };
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }
  if (password !== confirm) {
    return { error: "Passwords do not match." };
  }

  const existing = findUserByEmail(email);
  if (existing) {
    return {
      error: existing.google_id
        ? "An account with that email already exists. Try signing in with Google."
        : "An account with that email already exists.",
    };
  }

  let userId: string;
  try {
    userId = createPasswordUser(
      email,
      await bcrypt.hash(password, 12),
      username,
    );
  } catch (caught) {
    if (
      caught instanceof Error &&
      caught.message.toLowerCase().includes("unique")
    ) {
      return { error: "That username is already taken." };
    }
    throw caught;
  }

  await createSession(userId);
  redirect("/");
}

export async function login(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { email, password } = readCredentials(formData);

  if (!isValidEmail(email) || !password) {
    return { error: "Enter your email and password." };
  }

  const user = findUserByEmail(email);
  if (!user) {
    return { error: "Email or password is incorrect." };
  }
  if (!user.password_hash) {
    return { error: "This account uses Google sign-in." };
  }
  if (!(await bcrypt.compare(password, user.password_hash))) {
    return { error: "Email or password is incorrect." };
  }

  await createSession(user.id);
  redirect("/");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
