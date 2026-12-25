"use client";

import { useState, useTransition } from "react";
import { addBinderCard } from "@/app/actions/binder";
import { CardSearch } from "@/components/CardSearch";
import { finishLabel } from "@/lib/card-finish";

export function BinderAdd() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  return (
    <div className="stack">
      <CardSearch
        label="Add a card to your Trade Binder."
        onPick={(card) => {
          const formData = new FormData();
          formData.set("cardId", card.id);
          formData.set("name", card.name);
          if (card.image) formData.set("image", card.image);
          if (card.localId) formData.set("localId", card.localId);
          if (card.finish) formData.set("finish", card.finish);
          setMessage("");
          startTransition(async () => {
            try {
              await addBinderCard(formData);
              const finish = finishLabel(card.finish);
              setMessage(
                finish
                  ? `${card.name} (${finish}) is in For trade.`
                  : `${card.name} is in For trade.`,
              );
            } catch {
              setMessage("Could not add that card.");
            }
          });
        }}
      />
      {pending ? <p className="muted">Adding card...</p> : null}
      {message ? <p className="muted">{message}</p> : null}
    </div>
  );
}
