"use client";

import { useEffect, useState } from "react";
import { CardFace } from "@/components/CardFace";
import { finishLabel, type CardFinish } from "@/lib/card-finish";
import { cardNumberLabel } from "@/lib/card-label";
import type { CardSearchResult, ResolvedCard } from "@/lib/tcgdex";

export function CardSearch({
  label,
  onPick,
}: {
  label: string;
  onPick: (card: ResolvedCard & { finish?: CardFinish }) => void;
}) {
  const [query, setQuery] = useState("");
  const [cards, setCards] = useState<ResolvedCard[]>([]);
  const [status, setStatus] = useState("");
  const [pendingCard, setPendingCard] = useState<ResolvedCard | null>(null);
  const [loadingCard, setLoadingCard] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setCards([]);
      setStatus("");
      return;
    }

    const handle = window.setTimeout(async () => {
      setStatus("Searching...");
      try {
        const response = await fetch(
          `/api/cards/search?q=${encodeURIComponent(trimmed)}`,
        );
        if (!response.ok) {
          setCards([]);
          setStatus("Could not search cards.");
          return;
        }
        const data = (await response.json()) as CardSearchResult;
        setCards(data.cards);
        if (data.cards.length === 0) {
          setStatus(data.notice || "No cards found.");
        } else if (data.notice) {
          setStatus(data.notice);
        } else if (data.total > data.cards.length) {
          setStatus(
            `Showing ${data.cards.length} of ${data.total} cards. Add a set or number to narrow the search.`,
          );
        } else {
          setStatus("");
        }
      } catch {
        setCards([]);
        setStatus("Could not search cards.");
      }
    }, 250);

    return () => window.clearTimeout(handle);
  }, [query]);

  async function chooseCard(card: ResolvedCard) {
    setLoadingCard(true);
    setPendingCard(null);
    try {
      const response = await fetch(`/api/cards/${encodeURIComponent(card.id)}`);
      const detailed = response.ok
        ? ((await response.json()) as ResolvedCard)
        : card;
      const finishes = detailed.finishes ?? [];
      if (finishes.length <= 1) {
        onPick({ ...detailed, finish: finishes[0] });
        setQuery("");
        setCards([]);
        return;
      }
      setPendingCard({ ...detailed, finishes });
      setCards([]);
    } catch {
      onPick(card);
      setQuery("");
      setCards([]);
    } finally {
      setLoadingCard(false);
    }
  }

  function pickFinish(finish: CardFinish) {
    if (!pendingCard) return;
    onPick({ ...pendingCard, finish });
    setPendingCard(null);
    setQuery("");
    setCards([]);
  }

  return (
    <div className="stack">
      <div className="field">
        <label htmlFor={`search-${label}`}>{label}</label>
        <input
          id={`search-${label}`}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Name, set, or number, like prize pack or Druddigon"
        />
      </div>
      {status ? <p className="muted">{status}</p> : null}
      {loadingCard ? <p className="muted">Checking finishes...</p> : null}
      {pendingCard ? (
        <div className="finish-pick stack">
          <p>
            Choose a finish for {pendingCard.name}
            {cardNumberLabel(pendingCard.setCode, pendingCard.localId)
              ? ` (${cardNumberLabel(pendingCard.setCode, pendingCard.localId)})`
              : ""}
            .
          </p>
          <div className="tabs">
            {(pendingCard.finishes ?? []).map((finish) => (
              <button
                key={finish}
                className="btn"
                type="button"
                onClick={() => pickFinish(finish)}
              >
                {finishLabel(finish)}
              </button>
            ))}
            <button
              className="btn"
              type="button"
              onClick={() => setPendingCard(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}
      {cards.length > 0 ? (
        <ul className="card-grid">
          {cards.map((card) => (
            <li key={card.id}>
              <button
                className="card-pick"
                type="button"
                onClick={() => {
                  void chooseCard(card);
                }}
              >
                <CardFace name={card.name} image={card.image} />
                <span>{card.name}</span>
                {card.set || card.setCode || card.localId ? (
                  <span className="muted">
                    {[card.set, cardNumberLabel(card.setCode, card.localId)]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
