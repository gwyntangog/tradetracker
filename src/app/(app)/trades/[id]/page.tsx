import Link from "next/link";
import { notFound } from "next/navigation";
import { CardFace } from "@/components/CardFace";
import { DeleteEntryButton } from "@/components/DeleteEntryButton";
import { requireUser } from "@/lib/auth";
import { cardMetaLabel } from "@/lib/card-label";
import { entryKindLabel, getEntry, type EntryItem } from "@/lib/entries";
import { formatMoney } from "@/lib/money";
import { setCodesForCardIds } from "@/lib/cards";

function ItemTile({
  item,
  setCode,
}: {
  item: EntryItem;
  setCode?: string;
}) {
  if (item.kind === "cash") {
    return (
      <div className={item.direction === "gave" ? "cash-thumb out" : "cash-thumb"}>
        {formatMoney(item.cashAmount ?? 0)}
      </div>
    );
  }

  if (item.kind === "custom") {
    return (
      <>
        <div className="custom-thumb">{item.cardName ?? "Custom item"}</div>
        <p>
          {item.cardName}
          {item.quantity > 1 ? ` ×${item.quantity}` : ""}
        </p>
      </>
    );
  }

  return (
    <>
      <CardFace
        name={item.cardName ?? (item.kind === "sealed" ? "Sealed product" : "Card")}
        image={item.cardImage}
        product={item.kind === "sealed"}
      />
      <p>
        {item.cardName}
        {item.quantity > 1 ? ` ×${item.quantity}` : ""}
      </p>
      {item.kind === "sealed" && item.localId ? (
        <p className="muted">{item.localId}</p>
      ) : null}
      {item.kind === "card" &&
      cardMetaLabel(setCode, item.localId, item.finish) ? (
        <p className="muted">
          {cardMetaLabel(setCode, item.localId, item.finish)}
        </p>
      ) : null}
    </>
  );
}

export default async function TradeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const entry = getEntry(user.id, id);
  if (!entry) notFound();

  const gave = entry.items.filter((item) => item.direction === "gave");
  const got = entry.items.filter((item) => item.direction === "got");
  const setCodes = await setCodesForCardIds(
    entry.items
      .filter((item) => item.kind === "card" && item.cardId)
      .map((item) => item.cardId as string),
  );

  return (
    <main className="page">
      <section className="sheet stack">
        <div className="row">
          <h1>{entryKindLabel(entry.kind)}</h1>
          <Link className="btn" href="/trades">
            Back to history
          </Link>
          <Link className="btn solid" href={`/trades/${entry.id}/edit`}>
            Edit
          </Link>
          <DeleteEntryButton tradeId={entry.id} />
        </div>
        <p className="muted">
          {entry.tradedOn}
          {entry.counterparty ? ` · ${entry.counterparty}` : ""}
          {entry.place ? ` · ${entry.place}` : ""}
        </p>
        {entry.notes ? <p>{entry.notes}</p> : null}
        <div className="entry-sides">
          <section className="stack">
            <h2>You gave</h2>
            {gave.length === 0 ? <p className="empty">Nothing on this side.</p> : null}
            <ul className="card-grid">
              {gave.map((item) => (
                <li key={item.id}>
                  <ItemTile
                    item={item}
                    setCode={item.cardId ? setCodes[item.cardId] : undefined}
                  />
                </li>
              ))}
            </ul>
          </section>
          <section className="stack">
            <h2>You got</h2>
            {got.length === 0 ? <p className="empty">Nothing on this side.</p> : null}
            <ul className="card-grid">
              {got.map((item) => (
                <li key={item.id}>
                  <ItemTile
                    item={item}
                    setCode={item.cardId ? setCodes[item.cardId] : undefined}
                  />
                </li>
              ))}
            </ul>
          </section>
        </div>
      </section>
    </main>
  );
}
