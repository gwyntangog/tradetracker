"use client";

import { useActionState } from "react";
import Link from "next/link";
import { login, signup, type AuthFormState } from "@/app/actions/auth";

const initialState: AuthFormState = {};

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const action = mode === "signup" ? signup : login;
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form className="stack" action={formAction}>
      {mode === "signup" ? (
        <div className="field">
          <label htmlFor="username">Username</label>
          <input
            id="username"
            name="username"
            autoComplete="username"
            minLength={3}
            maxLength={20}
            required
          />
        </div>
      ) : null}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          required
        />
      </div>
      {mode === "signup" ? (
        <div className="field">
          <label htmlFor="confirm">Confirm password</label>
          <input
            id="confirm"
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
          />
        </div>
      ) : null}
      {state.error ? <p className="error">{state.error}</p> : null}
      <button className="btn solid" type="submit" disabled={pending}>
        {pending ? "Working..." : mode === "signup" ? "Create account" : "Log in"}
      </button>
      <p className="muted">
        {mode === "signup" ? (
          <>
            Already have an account? <Link href="/login">Log in</Link>
          </>
        ) : (
          <>
            Need an account? <Link href="/signup">Sign up</Link>
          </>
        )}
      </p>
    </form>
  );
}
