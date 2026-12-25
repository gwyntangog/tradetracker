"use client";

import { useActionState, useMemo, useState } from "react";
import {
  saveEditedEntry,
  saveEntry,
  type EntryFormState,
} from "@/app/actions/entries";
import { CardFace } from "@/components/CardFace";
import { CardSearch } from "@/components/CardSearch";
import { SealedSearch } from "@/components/SealedSearch";
import type {
  EntryCardInput,
  EntryCustomInput,
  EntryKind,
  EntrySealedInput,
  LedgerEntry,
} from "@/lib/entries";
import { cardLineKey, finishLabel, type CardFinish } from "@/lib/card-finish";
import { cardNumberLabel } from "@/lib/card-label";
import type { SealedProduct } from "@/lib/tcgapi";
import type { ResolvedCard } from "@/lib/tcgdex";

const initialState: EntryFormState = {};

function today() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function cardsFromEntry(entry: LedgerEntry, direction: "gave" | "got") {
  return entry.items
    .filter(
      (item) =>
        item.kind === "card" && item.direction === direction && item.cardId,
    )
    .map((item) => ({
      cardId: item.cardId as string,
      name: item.cardName ?? (item.cardId as string),
      image: item.cardImage ?? undefined,
      localId: item.localId ?? undefined,
      finish: (item.finish as EntryCardInput["finish"]) ?? undefined,
      quantity: item.quantity,
    }));
}

function customFromEntry(entry: LedgerEntry, direction: "gave" | "got") {
  return entry.items
    .filter((item) => item.kind === "custom" && item.direction === direction)
    .map((item) => ({
      name: item.cardName ?? "Custom item",
      quantity: item.quantity,
    }));
}

function sealedFromEntry(entry: LedgerEntry, direction: "gave" | "got") {
  return entry.items
    .filter(
      (item) =>
        item.kind === "sealed" && item.direction === direction && item.cardId,
    )
    .map((item) => ({
      productId: item.cardId as string,
      name: item.cardName ?? (item.cardId as string),
      image: item.cardImage ?? undefined,
      set: item.localId ?? undefined,
      quantity: item.quantity,
    }));
}

function cashFromEntry(entry: LedgerEntry, direction: "gave" | "got") {
  return (
    entry.items.find(
      (item) => item.kind === "cash" && item.direction === direction,
    )?.cashAmount ?? 0
  );
}

function addCard(
  cards: EntryCardInput[],
  picked: ResolvedCard & { finish?: CardFinish },
) {
  const existing = cards.find(
    (card) =>
      card.cardId === picked.id && (card.finish ?? "") === (picked.finish ?? ""),
  );
  if (existing) {
    return cards.map((card) =>
      card.cardId === picked.id && (card.finish ?? "") === (picked.finish ?? "")
        ? { ...card, quantity: card.quantity + 1 }
        : card,
    );
  }

  return [
    ...cards,
    {
      cardId: picked.id,
      name: picked.name,
      image: picked.image,
      localId: picked.localId,
      setCode: picked.setCode,
      finish: picked.finish,
      quantity: 1,
    },
  ];
}

function addSealed(items: EntrySealedInput[], picked: SealedProduct) {
  const existing = items.find((item) => item.productId === picked.id);
  if (existing) {
    return items.map((item) =>
      item.productId === picked.id
        ? { ...item, quantity: item.quantity + 1 }
        : item,
    );
  }

  return [
    ...items,
    {
      productId: picked.id,
      name: picked.name,
      image: picked.image,
      set: picked.set,
      quantity: 1,
    },
  ];
}

function addCustom(items: EntryCustomInput[], next: EntryCustomInput) {
  const existing = items.find(
    (item) => item.name.toLowerCase() === next.name.toLowerCase(),
  );
  if (existing) {
    return items.map((item) =>
      item.name.toLowerCase() === next.name.toLowerCase()
        ? { ...item, quantity: item.quantity + next.quantity }
        : item,
    );
  }
  return [...items, next];
}

function SelectedCards({
  cards,
  onRemove,
}: {
  cards: EntryCardInput[];
  onRemove: (lineKey: string) => void;
}) {
  if (cards.length === 0) {
    return <p className="empty">No cards added yet.</p>;
  }

  return (
    <ul className="card-grid">
      {cards.map((card) => {
        const lineKey = cardLineKey(card.cardId, card.finish);
        const finish = finishLabel(card.finish);
        return (
          <li key={lineKey} className="selected-card">
            <CardFace name={card.name} image={card.image} />
            <span>
              {card.name}
              {card.quantity > 1 ? ` ×${card.quantity}` : ""}
            </span>
            {cardNumberLabel(card.setCode, card.localId) || finish ? (
              <span className="muted">
                {[cardNumberLabel(card.setCode, card.localId), finish]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            ) : null}
            <button className="btn" type="button" onClick={() => onRemove(lineKey)}>
              Remove
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function SelectedSealed({
  items,
  onRemove,
}: {
  items: EntrySealedInput[];
  onRemove: (productId: string) => void;
}) {
  if (items.length === 0) {
    return <p className="empty">No sealed products added yet.</p>;
  }

  return (
    <ul className="card-grid">
      {items.map((item) => (
        <li key={item.productId} className="selected-card">
          <CardFace name={item.name} image={item.image} product />
          <span>
            {item.name}
            {item.quantity > 1 ? ` ×${item.quantity}` : ""}
          </span>
          {item.set ? <span className="muted">{item.set}</span> : null}
          <button
            className="btn"
            type="button"
            onClick={() => onRemove(item.productId)}
          >
            Remove
          </button>
        </li>
      ))}
    </ul>
  );
}

function CustomItems({
  items,
  onAdd,
  onRemove,
}: {
  items: EntryCustomInput[];
  onAdd: (item: EntryCustomInput) => void;
  onRemove: (name: string) => void;
}) {
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [showFields, setShowFields] = useState(false);

  function addItem() {
    if (!showFields) {
      setShowFields(true);
      return;
    }

    const trimmed = name.trim();
    if (!trimmed) return;
    onAdd({
      name: trimmed,
      quantity: Math.max(1, Math.floor(Number(quantity) || 1)),
    });
    setName("");
    setQuantity("1");
  }

  return (
    <div className="stack">
      {showFields ? (
        <div className="custom-add">
          <div className="field">
            <label>Custom item</label>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Handmade playmat, dice bag..."
              autoFocus
            />
          </div>
          <div className="field custom-qty">
            <label>Quantity</label>
            <input
              type="number"
              min="1"
              step="1"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
          </div>
        </div>
      ) : null}
      <button className="btn" type="button" onClick={addItem}>
        Add custom item
      </button>
      {items.length > 0 ? (
        <ul className="custom-list">
          {items.map((item) => (
            <li key={item.name} className="custom-row">
              <span>
                {item.name}
                {item.quantity > 1 ? ` ×${item.quantity}` : ""}
              </span>
              <button
                className="btn"
                type="button"
                onClick={() => onRemove(item.name)}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function EntryForm({
  initialKind = "trade",
  entry,
}: {
  initialKind?: EntryKind;
  entry?: LedgerEntry;
}) {
  const editing = Boolean(entry);
  const [kind, setKind] = useState<EntryKind>(entry?.kind ?? initialKind);
  const [gaveCards, setGaveCards] = useState<EntryCardInput[]>(
    entry ? cardsFromEntry(entry, "gave") : [],
  );
  const [gotCards, setGotCards] = useState<EntryCardInput[]>(
    entry ? cardsFromEntry(entry, "got") : [],
  );
  const [gaveCustom, setGaveCustom] = useState<EntryCustomInput[]>(
    entry ? customFromEntry(entry, "gave") : [],
  );
  const [gotCustom, setGotCustom] = useState<EntryCustomInput[]>(
    entry ? customFromEntry(entry, "got") : [],
  );
  const [gaveSealed, setGaveSealed] = useState<EntrySealedInput[]>(
    entry ? sealedFromEntry(entry, "gave") : [],
  );
  const [gotSealed, setGotSealed] = useState<EntrySealedInput[]>(
    entry ? sealedFromEntry(entry, "got") : [],
  );
  const [state, formAction, pending] = useActionState(
    editing ? saveEditedEntry : saveEntry,
    initialState,
  );

  const copy = useMemo(() => {
    if (kind === "purchase") {
      return {
        title: "Log a purchase",
        counterparty: "Seller",
        cashGave: "Cash paid",
        cashGot: "",
      };
    }
    if (kind === "sale") {
      return {
        title: "Log a sale",
        counterparty: "Buyer",
        cashGave: "",
        cashGot: "Cash received",
      };
    }
    return {
      title: editing ? "Save changes" : "Log a trade",
      counterparty: "Other person",
      cashGave: "Cash you gave",
      cashGot: "Cash you got",
    };
  }, [editing, kind]);

  const cashGave = entry ? cashFromEntry(entry, "gave") : 0;
  const cashGot = entry ? cashFromEntry(entry, "got") : 0;

  return (
    <form className="stack" action={formAction}>
      {editing ? null : (
        <div className="tabs">
          {(["trade", "purchase", "sale"] as const).map((value) => (
            <button
              key={value}
              className={kind === value ? "btn solid" : "btn"}
              type="button"
              onClick={() => setKind(value)}
            >
              {value === "trade" ? "Trade" : value === "purchase" ? "Purchase" : "Sale"}
            </button>
          ))}
        </div>
      )}
      <p className="muted">
        {kind === "purchase"
          ? "A purchase is cash out and items in. Search cards and sealed product, or add a custom item for crafts."
          : kind === "sale"
            ? "A sale is items out and cash in. Search cards and sealed product, or add a custom item for crafts."
            : "A trade can mix cards, sealed product, custom items, and cash on both sides."}
      </p>

      <input type="hidden" name="kind" value={kind} />
      {entry ? <input type="hidden" name="tradeId" value={entry.id} /> : null}
      <input type="hidden" name="gaveCards" value={JSON.stringify(gaveCards)} />
      <input type="hidden" name="gotCards" value={JSON.stringify(gotCards)} />
      <input type="hidden" name="gaveCustom" value={JSON.stringify(gaveCustom)} />
      <input type="hidden" name="gotCustom" value={JSON.stringify(gotCustom)} />
      <input type="hidden" name="gaveSealed" value={JSON.stringify(gaveSealed)} />
      <input type="hidden" name="gotSealed" value={JSON.stringify(gotSealed)} />

      <div className="field">
        <label htmlFor="tradedOn">Date</label>
        <input
          id="tradedOn"
          name="tradedOn"
          type="date"
          defaultValue={entry?.tradedOn ?? today()}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="counterparty">{copy.counterparty}</label>
        <input
          id="counterparty"
          name="counterparty"
          defaultValue={entry?.counterparty ?? ""}
        />
      </div>
      <div className="field">
        <label htmlFor="place">Place</label>
        <input
          id="place"
          name="place"
          placeholder="Card show, locals, Discord..."
          defaultValue={entry?.place ?? ""}
        />
      </div>

      {kind !== "purchase" ? (
        <section className="stack">
          <h2>{kind === "sale" ? "Items sold" : "What you gave"}</h2>
          <CardSearch
            label={kind === "sale" ? "Search cards sold" : "Search cards you gave"}
            onPick={(card) => setGaveCards((cards) => addCard(cards, card))}
          />
          <SelectedCards
            cards={gaveCards}
            onRemove={(lineKey) =>
              setGaveCards((cards) =>
                cards.filter(
                  (card) => cardLineKey(card.cardId, card.finish) !== lineKey,
                ),
              )
            }
          />
          <SealedSearch
            label={
              kind === "sale"
                ? "Search sealed product sold"
                : "Search sealed product you gave"
            }
            onPick={(product) =>
              setGaveSealed((items) => addSealed(items, product))
            }
          />
          <SelectedSealed
            items={gaveSealed}
            onRemove={(productId) =>
              setGaveSealed((items) =>
                items.filter((item) => item.productId !== productId),
              )
            }
          />
          <CustomItems
            items={gaveCustom}
            onAdd={(item) => setGaveCustom((items) => addCustom(items, item))}
            onRemove={(name) =>
              setGaveCustom((items) => items.filter((item) => item.name !== name))
            }
          />
        </section>
      ) : null}

      {kind !== "sale" ? (
        <section className="stack">
          <h2>{kind === "purchase" ? "Items bought" : "What you got"}</h2>
          <CardSearch
            label={kind === "purchase" ? "Search cards bought" : "Search cards you got"}
            onPick={(card) => setGotCards((cards) => addCard(cards, card))}
          />
          <SelectedCards
            cards={gotCards}
            onRemove={(lineKey) =>
              setGotCards((cards) =>
                cards.filter(
                  (card) => cardLineKey(card.cardId, card.finish) !== lineKey,
                ),
              )
            }
          />
          <SealedSearch
            label={
              kind === "purchase"
                ? "Search sealed product bought"
                : "Search sealed product you got"
            }
            onPick={(product) =>
              setGotSealed((items) => addSealed(items, product))
            }
          />
          <SelectedSealed
            items={gotSealed}
            onRemove={(productId) =>
              setGotSealed((items) =>
                items.filter((item) => item.productId !== productId),
              )
            }
          />
          <CustomItems
            items={gotCustom}
            onAdd={(item) => setGotCustom((items) => addCustom(items, item))}
            onRemove={(name) =>
              setGotCustom((items) => items.filter((item) => item.name !== name))
            }
          />
        </section>
      ) : null}

      {copy.cashGave ? (
        <div className="field">
          <label htmlFor="cashGave">{copy.cashGave}</label>
          <input
            id="cashGave"
            name="cashGave"
            type="number"
            min="0"
            step="0.01"
            defaultValue={cashGave > 0 ? cashGave : ""}
          />
        </div>
      ) : (
        <input type="hidden" name="cashGave" value="0" />
      )}
      {copy.cashGot ? (
        <div className="field">
          <label htmlFor="cashGot">{copy.cashGot}</label>
          <input
            id="cashGot"
            name="cashGot"
            type="number"
            min="0"
            step="0.01"
            defaultValue={cashGot > 0 ? cashGot : ""}
          />
        </div>
      ) : (
        <input type="hidden" name="cashGot" value="0" />
      )}

      <div className="field">
        <label htmlFor="notes">Notes</label>
        <textarea
          id="notes"
          name="notes"
          rows={3}
          defaultValue={entry?.notes ?? ""}
        />
      </div>

      {state.error ? <p className="error">{state.error}</p> : null}
      <button className="btn solid" type="submit" disabled={pending}>
        {pending ? "Saving..." : editing ? "Save changes" : copy.title}
      </button>
    </form>
  );
}
