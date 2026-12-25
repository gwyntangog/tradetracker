import "server-only";

import {
  fetchPrizePackCard,
  isPrizePackCardId,
  prizePackSetCode,
  searchPrizePackCards,
} from "./prize-packs";
import {
  fetchCard as fetchTcgdexCard,
  searchCards as searchTcgdexCards,
  setCodeForCardId as tcgdexSetCodeForCardId,
  type CardSearchResult,
  type ResolvedCard,
} from "./tcgdex";

export type { CardSearchResult, ResolvedCard };
export { cardImageFallback, cardImageSrc } from "./tcgdex";

const SEARCH_LIMIT = 250;
const PRIZE_PACK_SLOTS = 80;

export async function searchCards(query: string): Promise<CardSearchResult> {
  const [regular, prize] = await Promise.all([
    searchTcgdexCards(query),
    searchPrizePackCards(query),
  ]);

  const prizeCards = prize.cards.slice(0, PRIZE_PACK_SLOTS);
  const regularCards = regular.cards.slice(
    0,
    Math.max(0, SEARCH_LIMIT - prizeCards.length),
  );
  const cards = [...regularCards, ...prizeCards];

  return {
    cards,
    total: regular.total + prize.cards.length,
    notice: prize.notice ?? undefined,
  };
}

export async function fetchCard(id: string): Promise<ResolvedCard> {
  if (isPrizePackCardId(id)) return fetchPrizePackCard(id);
  return fetchTcgdexCard(id);
}

export async function setCodeForCardId(cardId: string) {
  return prizePackSetCode(cardId) ?? tcgdexSetCodeForCardId(cardId);
}

export async function setCodesForCardIds(cardIds: string[]) {
  const uniqueIds = [...new Set(cardIds.filter(Boolean))];
  const pairs = await Promise.all(
    uniqueIds.map(async (cardId) => [cardId, await setCodeForCardId(cardId)] as const),
  );
  return Object.fromEntries(pairs) as Record<string, string | undefined>;
}
