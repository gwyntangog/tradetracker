import Link from "next/link";
import { BinderCardGrid } from "@/components/BinderCardGrid";
import { requireUser } from "@/lib/auth";
import { setCodesForCardIds } from "@/lib/cards";
import { listBinderCards } from "@/lib/entries";

export default async function TradedCardsPage() {
  const user = await requireUser();
  const cards = listBinderCards(user.id, "traded");
  const setCodes = await setCodesForCardIds(cards.map((card) => card.cardId));

  return (
    <main className="page">
      <section className="sheet stack">
        <div>
          <h1>Traded</h1>
          <p className="muted">Cards you already traded away.</p>
        </div>
        {cards.length === 0 ? (
          <p className="empty">No traded cards yet.</p>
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
