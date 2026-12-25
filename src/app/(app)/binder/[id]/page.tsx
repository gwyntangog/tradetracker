import Link from "next/link";
import { notFound } from "next/navigation";
import { BinderCardActions } from "@/components/BinderCardActions";
import { BinderFinishForm } from "@/components/BinderFinishForm";
import { BinderHideForm } from "@/components/BinderHideForm";
import { HiddenCardFace } from "@/components/HiddenCardFace";
import { requireUser } from "@/lib/auth";
import { getBinderCard } from "@/lib/entries";
import { cardMetaLabel } from "@/lib/card-label";
import { fetchCard, setCodeForCardId } from "@/lib/cards";

function statusLabel(status: "for_trade" | "traded" | "received") {
  if (status === "for_trade") return "For trade";
  if (status === "traded") return "Traded";
  return "Received";
}

export default async function BinderCardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const card = getBinderCard(user.id, id);
  if (!card) notFound();
  const [setCode, details] = await Promise.all([
    setCodeForCardId(card.cardId),
    fetchCard(card.cardId),
  ]);
  const metaLabel = cardMetaLabel(setCode, card.localId, card.finish);

  return (
    <main className="page">
      <section className="sheet stack">
        <h1>{card.cardName ?? card.cardId}</h1>
        <div className="card-detail">
          <HiddenCardFace
            name={card.cardName ?? card.cardId}
            image={card.cardImage}
            hidden={card.hidden}
          />
        </div>
        <p className="muted">
          {statusLabel(card.status)}
          {metaLabel ? ` · ${metaLabel}` : ""}
          {card.quantity > 1 ? ` · ×${card.quantity}` : ""}
          {card.hidden ? " · Hidden from others" : ""}
        </p>
        <BinderFinishForm
          binderId={card.id}
          finishes={details.finishes ?? []}
          currentFinish={card.finish}
        />
        <p className="muted">Cash stays on the trade, not on the card.</p>
        <div className="row">
          <BinderHideForm binderId={card.id} hidden={card.hidden} />
          <BinderCardActions binderId={card.id} status={card.status} />
          {card.tradeId ? (
            <Link className="btn" href={`/trades/${card.tradeId}`}>
              Open related entry
            </Link>
          ) : null}
          <Link
            className="btn"
            href={
              card.status === "traded"
                ? "/trades/traded"
                : card.status === "received"
                  ? "/trades/received"
                  : "/binder"
            }
          >
            {card.status === "traded"
              ? "Back to traded"
              : card.status === "received"
                ? "Back to received"
                : "Back to trade binder"}
          </Link>
        </div>
      </section>
    </main>
  );
}
