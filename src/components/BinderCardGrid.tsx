import Link from "next/link";
import { HiddenCardFace } from "@/components/HiddenCardFace";
import { cardMetaLabel } from "@/lib/card-label";
import type { BinderCard } from "@/lib/entries";

export function BinderCardGrid({
  cards,
  setCodes,
}: {
  cards: BinderCard[];
  setCodes: Record<string, string | undefined>;
}) {
  return (
    <ul className="card-grid">
      {cards.map((card) => (
        <li key={card.id}>
          <Link className="card-pick" href={`/binder/${card.id}`}>
            <HiddenCardFace
              name={card.cardName ?? card.cardId}
              image={card.cardImage}
              hidden={card.hidden}
            />
            <span>
              {card.cardName ?? card.cardId}
              {card.quantity > 1 ? ` ×${card.quantity}` : ""}
            </span>
            {cardMetaLabel(setCodes[card.cardId], card.localId, card.finish) ? (
              <span className="muted">
                {cardMetaLabel(setCodes[card.cardId], card.localId, card.finish)}
              </span>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
