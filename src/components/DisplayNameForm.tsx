"use client";

import { useActionState } from "react";
import { saveDisplayName, type FriendFormState } from "@/app/actions/friends";

const initialState: FriendFormState = {};

export function DisplayNameForm({
  displayName,
}: {
  displayName: string | null;
}) {
  const [state, formAction, pending] = useActionState(
    saveDisplayName,
    initialState,
  );

  return (
    <form className="stack" action={formAction}>
      <div className="field">
        <label htmlFor="displayName">Username</label>
        <input
          id="displayName"
          name="displayName"
          defaultValue={displayName ?? ""}
          placeholder="Unique name friends can search"
          minLength={3}
          maxLength={20}
          required
        />
      </div>
      {state.error ? <p className="error">{state.error}</p> : null}
      {state.message ? <p className="muted">{state.message}</p> : null}
      <button className="btn" type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save username"}
      </button>
    </form>
  );
}
