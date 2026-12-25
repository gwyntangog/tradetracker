export const CARD_FINISHES = [
  "normal",
  "holo",
  "reverse",
  "reverse-pokeball",
  "reverse-masterball",
] as const;

export type CardFinish = (typeof CARD_FINISHES)[number];

export function isCardFinish(value: string | null | undefined): value is CardFinish {
  return CARD_FINISHES.includes(value as CardFinish);
}

export function finishLabel(finish?: string | null) {
  if (finish === "normal") return "Normal";
  if (finish === "holo") return "Holofoil";
  if (finish === "reverse") return "Reverse Holofoil";
  if (finish === "reverse-pokeball") return "Poké Ball Reverse";
  if (finish === "reverse-masterball") return "Master Ball Reverse";
  return "";
}

export function cardLineKey(cardId: string, finish?: string | null) {
  return `${cardId}::${finish ?? ""}`;
}
