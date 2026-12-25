import { redirect } from "next/navigation";
import { BinderAdd } from "@/components/BinderAdd";
import { BinderCardGrid } from "@/components/BinderCardGrid";
import { requireUser } from "@/lib/auth";
import { listBinderCards } from "@/lib/entries";
import { setCodesForCardIds } from "@/lib/cards";

export default async function BinderPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await requireUser();
  const { tab } = await searchParams;
  if (tab === "traded") redirect("/trades/traded");
  if (tab === "received") redirect("/trades/received");

  const cards = listBinderCards(user.id, "for_trade");
  const setCodes = await setCodesForCardIds(cards.map((card) => card.cardId));

  return (
    <main className="page">
      <section className="sheet stack">
        <div>
          <h1>Trade binder</h1>
          <p className="muted">Cards you are open to trade.</p>
        </div>
        <BinderAdd />
        {cards.length === 0 ? (
          <p className="empty">No cards in your trade binder yet.</p>
        ) : (
          <BinderCardGrid cards={cards} setCodes={setCodes} />
        )}
      </section>
    </main>
  );
}
