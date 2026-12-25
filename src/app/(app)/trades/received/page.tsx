import Link from "next/link";
import { BinderCardGrid } from "@/components/BinderCardGrid";
import { requireUser } from "@/lib/auth";
import { setCodesForCardIds } from "@/lib/cards";
import { listBinderCards } from "@/lib/entries";

export default async function ReceivedCardsPage() {
  const user = await requireUser();
  const cards = listBinderCards(user.id, "received");
  const setCodes = await setCodesForCardIds(cards.map((card) => card.cardId));

  return (
    <main className="page">
      <section className="sheet stack">
        <div>
          <h1>Received</h1>
          <p className="muted">
            Cards that came in from trades and purchases.
          </p>
        </div>
        {cards.length === 0 ? (
          <p className="empty">No received cards yet.</p>
        ) : (
          <BinderCardGrid cards={cards} setCodes={setCodes} />
        )}
        <Link className="btn" href="/trades">
          Back to history
        </Link>
      </section>
    </main>
  );
}
