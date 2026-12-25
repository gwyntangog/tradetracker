"use client";

import { useActionState } from "react";
import { addFriend, type FriendFormState } from "@/app/actions/friends";

const initialState: FriendFormState = {};

export function FriendAddForm() {
  const [state, formAction, pending] = useActionState(addFriend, initialState);

  return (
    <form className="stack" action={formAction}>
      <div className="field">
        <label htmlFor="friend-query">Add a friend by username or email</label>
        <input
          id="friend-query"
          name="friend"
          placeholder="MochiCoffee or friend@example.com"
          required
        />
      </div>
      {state.error ? <p className="error">{state.error}</p> : null}
      {state.message ? <p className="muted">{state.message}</p> : null}
      <button className="btn solid" type="submit" disabled={pending}>
        {pending ? "Sending..." : "Send friend request"}
      </button>
    </form>
  );
}
