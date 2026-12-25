import Link from "next/link";
import { notFound } from "next/navigation";
import { CardFace } from "@/components/CardFace";
import { requireUser } from "@/lib/auth";
import { listBinderCards } from "@/lib/entries";
import { cardMetaLabel } from "@/lib/card-label";
import { getFriendProfile, personLabel } from "@/lib/friends";
import { setCodesForCardIds } from "@/lib/cards";

const tabs = [
  { id: "for_trade", label: "For trade" },
  { id: "traded", label: "Traded" },
  { id: "received", label: "Received" },
] as const;

type BinderTab = (typeof tabs)[number]["id"];

function isBinderTab(value: string | undefined): value is BinderTab {
  return tabs.some((tab) => tab.id === value);
}

export default async function FriendBinderPage({
  params,
  searchParams,
}: {
  params: Promise<{ userId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await requireUser();
  const { userId } = await params;
  const { tab } = await searchParams;
  const friend = getFriendProfile(user.id, userId);
  if (!friend) notFound();

  const current: BinderTab = isBinderTab(tab) ? tab : "for_trade";
  const currentLabel = tabs.find((item) => item.id === current)?.label;
  const cards = listBinderCards(friend.id, current, { includeHidden: false });
  const setCodes = await setCodesForCardIds(cards.map((card) => card.cardId));

  return (
    <main className="page">
      <section className="sheet stack">
        <div>
          <h1>{personLabel(friend)}</h1>
          <p className="muted">
            Their trade binder. Hidden cards and cash stay with the owner.
          </p>
        </div>
        <div className="tabs">
          {tabs.map((item) => (
            <Link
              key={item.id}
              className={item.id === current ? "btn solid" : "btn"}
              href={`/friends/${friend.id}?tab=${item.id}`}
            >
              {item.label}
            </Link>
          ))}
        </div>
        {cards.length === 0 ? (
          <p className="empty">No cards in {currentLabel} yet.</p>
        ) : (
          <ul className="card-grid">
            {cards.map((card) => (
              <li key={card.id}>
                <Link
                  className="card-pick"
                  href={`/friends/${friend.id}/${card.id}`}
                >
                  <CardFace
                    name={card.cardName ?? card.cardId}
                    image={card.cardImage}
                  />
                  <span>
                    {card.cardName ?? card.cardId}
                    {card.quantity > 1 ? ` ×${card.quantity}` : ""}
                  </span>
                  {cardMetaLabel(
                    setCodes[card.cardId],
                    card.localId,
                    card.finish,
                  ) ? (
                    <span className="muted">
                      {cardMetaLabel(
                        setCodes[card.cardId],
                        card.localId,
                        card.finish,
                      )}
                    </span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link className="btn" href="/friends">
          Back to friends
        </Link>
      </section>
    </main>
  );
}
