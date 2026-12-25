import Link from "next/link";
import { notFound } from "next/navigation";
import { CardFace } from "@/components/CardFace";
import { requireUser } from "@/lib/auth";
import { getVisibleBinderCard } from "@/lib/entries";
import { cardMetaLabel } from "@/lib/card-label";
import { getFriendProfile, personLabel } from "@/lib/friends";
import { setCodeForCardId } from "@/lib/cards";

function statusLabel(status: "for_trade" | "traded" | "received") {
  if (status === "for_trade") return "For trade";
  if (status === "traded") return "Traded";
  return "Received";
}

export default async function FriendBinderCardPage({
  params,
}: {
  params: Promise<{ userId: string; cardId: string }>;
}) {
  const user = await requireUser();
  const { userId, cardId } = await params;
  const friend = getFriendProfile(user.id, userId);
  if (!friend) notFound();

  const card = getVisibleBinderCard(friend.id, cardId);
  if (!card) notFound();

  const metaLabel = cardMetaLabel(
    await setCodeForCardId(card.cardId),
    card.localId,
    card.finish,
  );

  return (
    <main className="page">
      <section className="sheet stack">
        <h1>{card.cardName ?? card.cardId}</h1>
        <p className="muted">{personLabel(friend)}</p>
        <div className="card-detail">
          <CardFace name={card.cardName ?? card.cardId} image={card.cardImage} />
        </div>
        <p className="muted">
          {statusLabel(card.status)}
          {metaLabel ? ` · ${metaLabel}` : ""}
          {card.quantity > 1 ? ` · ×${card.quantity}` : ""}
        </p>
        <Link className="btn" href={`/friends/${friend.id}?tab=${card.status}`}>
          Back to trade binder
        </Link>
      </section>
    </main>
  );
}
