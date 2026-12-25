"use client";

import {
  moveBinderCardToForTrade,
  removeBinderCard,
} from "@/app/actions/binder";

export function BinderCardActions({
  binderId,
  status,
}: {
  binderId: string;
  status: "for_trade" | "traded" | "received";
}) {
  if (status === "for_trade") {
    return (
      <form
        action={removeBinderCard}
        onSubmit={(event) => {
          if (!window.confirm("Remove this card from For trade?")) {
            event.preventDefault();
          }
        }}
      >
        <input type="hidden" name="binderId" value={binderId} />
        <button className="btn danger" type="submit">
          Remove from For trade
        </button>
      </form>
    );
  }

  if (status === "received") {
    return (
      <form action={moveBinderCardToForTrade}>
        <input type="hidden" name="binderId" value={binderId} />
        <button className="btn solid" type="submit">
          Move to For trade
        </button>
      </form>
    );
  }

  return null;
}
