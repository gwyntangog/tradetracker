"use client";

import { removeEntry } from "@/app/actions/entries";

export function DeleteEntryButton({ tradeId }: { tradeId: string }) {
  return (
    <form
      action={removeEntry}
      onSubmit={(event) => {
        if (!window.confirm("Delete this entry? Binder cards from it will be updated.")) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="tradeId" value={tradeId} />
      <button className="btn danger" type="submit">
        Delete
      </button>
    </form>
  );
}
