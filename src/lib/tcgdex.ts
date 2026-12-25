import {
  CARD_FINISHES,
  type CardFinish,
} from "./card-finish";

export type ResolvedCard = {
  id: string;
  name: string;
  set?: string;
  setCode?: string;
  localId?: string;
  image?: string;
  finishes?: CardFinish[];
};

export type CardSearchResult = {
  cards: ResolvedCard[];
  total: number;
  notice?: string;
};

type TcgdexCard = {
  id?: string;
  name?: string;
  localId?: string;
  image?: string;
  set?: { id?: string; name?: string };
  variants?: {
    normal?: boolean;
    reverse?: boolean;
    holo?: boolean;
  };
  variants_detailed?: {
    type?: string;
    foil?: string;
    stamp?: string[];
  }[];
};

type TcgdexSetBrief = {
  id: string;
  name: string;
};

type TcgdexSetDetail = TcgdexSetBrief & {
  abbreviation?: { official?: string; localized?: string };
  tcgOnline?: string;
};

const SEARCH_LIMIT = 250;

let setsPromise: Promise<TcgdexSetBrief[]> | null = null;
let pocketSetIdsPromise: Promise<Set<string>> | null = null;
const setDetailPromises = new Map<string, Promise<TcgdexSetDetail | null>>();

export function cardImageSrc(image?: string) {
  if (!image) return undefined;
  if (/\.(png|jpe?g|webp)$/i.test(image)) return image;
  return `${image}/high.webp`;
}

export function cardImageFallback(image?: string) {
  if (!image) return undefined;
  if (/\.(png|jpe?g|webp)$/i.test(image)) return image;
  return `${image}/high.png`;
}

function toResolvedCard(
  card: TcgdexCard,
  fallbackId: string,
  sets: TcgdexSetBrief[] = [],
): ResolvedCard {
  const id = card.id ?? fallbackId;
  const setId = card.set?.id ?? setIdFromCardId(id, sets);
  const setName =
    card.set?.name ?? sets.find((set) => set.id === setId)?.name;

  return {
    id,
    name: card.name ?? fallbackId,
    set: setName,
    localId: card.localId,
    image: card.image ?? fallbackCardImage(setId, card.localId),
  };
}

async function getSetDetail(setId: string) {
  const cached = setDetailPromises.get(setId);
  if (cached) return cached;

  const pending = fetch(
    `https://api.tcgdex.net/v2/en/sets/${encodeURIComponent(setId)}`,
  )
    .then(async (response) => {
      if (!response.ok) return null;
      return (await response.json()) as TcgdexSetDetail;
    })
    .catch(() => {
      setDetailPromises.delete(setId);
      return null;
    });

  setDetailPromises.set(setId, pending);
  return pending;
}

function setCodeFromDetail(detail: TcgdexSetDetail | null, setId: string) {
  return (
    detail?.abbreviation?.official?.trim() ||
    detail?.abbreviation?.localized?.trim() ||
    detail?.tcgOnline?.trim() ||
    setId.toUpperCase()
  );
}

export async function setCodeForCardId(cardId: string) {
  const sets = await getSets();
  const setId = setIdFromCardId(cardId, sets);
  if (!setId) return undefined;
  return setCodeFromDetail(await getSetDetail(setId), setId);
}

export async function setCodesForCardIds(cardIds: string[]) {
  const uniqueIds = [...new Set(cardIds.filter(Boolean))];
  const pairs = await Promise.all(
    uniqueIds.map(async (cardId) => [cardId, await setCodeForCardId(cardId)] as const),
  );
  return Object.fromEntries(pairs) as Record<string, string | undefined>;
}

async function withSetCodes(cards: ResolvedCard[]) {
  const codes = await setCodesForCardIds(cards.map((card) => card.id));
  return cards.map((card) => ({
    ...card,
    setCode: codes[card.id],
  }));
}

function fallbackCardImage(setId?: string, localId?: string) {
  if (!setId || !localId) return undefined;
  return `https://images.pokemontcg.io/${setId}/${localId}_hires.png`;
}

function setIdFromCardId(cardId: string, sets: TcgdexSetBrief[]) {
  const match = [...sets]
    .sort((a, b) => b.id.length - a.id.length)
    .find((set) => cardId.startsWith(`${set.id}-`));
  if (match) return match.id;

  const splitAt = cardId.lastIndexOf("-");
  return splitAt > 0 ? cardId.slice(0, splitAt) : undefined;
}

async function getSets(): Promise<TcgdexSetBrief[]> {
  if (!setsPromise) {
    setsPromise = fetch("https://api.tcgdex.net/v2/en/sets")
      .then(async (response) => {
        if (!response.ok) return [];
        return (await response.json()) as TcgdexSetBrief[];
      })
      .catch(() => {
        setsPromise = null;
        return [];
      });
  }

  return setsPromise;
}

async function getPocketSetIds() {
  if (!pocketSetIdsPromise) {
    pocketSetIdsPromise = fetch("https://api.tcgdex.net/v2/en/series/tcgp")
      .then(async (response) => {
        if (!response.ok) return new Set<string>();
        const series = (await response.json()) as {
          sets?: { id?: string }[];
        };
        return new Set(
          (series.sets ?? [])
            .map((set) => set.id?.trim())
            .filter((id): id is string => Boolean(id)),
        );
      })
      .catch(() => {
        pocketSetIdsPromise = null;
        return new Set<string>();
      });
  }

  return pocketSetIdsPromise;
}

function isPocketCard(
  card: TcgdexCard,
  sets: TcgdexSetBrief[],
  pocketSetIds: Set<string>,
) {
  const setId = card.set?.id ?? setIdFromCardId(card.id ?? "", sets);
  return Boolean(setId && pocketSetIds.has(setId));
}

function physicalSets(sets: TcgdexSetBrief[], pocketSetIds: Set<string>) {
  return sets.filter((set) => !pocketSetIds.has(set.id));
}

async function fetchCardList(
  params: Record<string, string>,
): Promise<TcgdexCard[]> {
  const url = new URL("https://api.tcgdex.net/v2/en/cards");
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value);
  }

  try {
    const response = await fetch(url);
    if (!response.ok) return [];
    return (await response.json()) as TcgdexCard[];
  } catch {
    return [];
  }
}

function addFinish(finishes: CardFinish[], finish: CardFinish) {
  if (!finishes.includes(finish)) finishes.push(finish);
}

export function finishesFromCard(card: TcgdexCard): CardFinish[] {
  const finishes: CardFinish[] = [];
  const detailed = card.variants_detailed ?? [];

  if (detailed.length > 0) {
    for (const variant of detailed) {
      if (variant.stamp && variant.stamp.length > 0) continue;
      if (variant.type === "normal") addFinish(finishes, "normal");
      if (variant.type === "holo") addFinish(finishes, "holo");
      if (variant.type === "reverse" && !variant.foil) {
        addFinish(finishes, "reverse");
      }
      if (variant.type === "reverse" && variant.foil === "pokeball") {
        addFinish(finishes, "reverse-pokeball");
      }
      if (variant.type === "reverse" && variant.foil === "masterball") {
        addFinish(finishes, "reverse-masterball");
      }
    }
  } else {
    if (card.variants?.normal) addFinish(finishes, "normal");
    if (card.variants?.holo) addFinish(finishes, "holo");
    if (card.variants?.reverse) addFinish(finishes, "reverse");
  }

  return CARD_FINISHES.filter((finish) => finishes.includes(finish));
}

export async function fetchCard(id: string): Promise<ResolvedCard> {
  try {
    const response = await fetch(
      `https://api.tcgdex.net/v2/en/cards/${encodeURIComponent(id)}`,
    );
    if (!response.ok) {
      return { id, name: id };
    }

    const sets = await getSets();
    const raw = (await response.json()) as TcgdexCard;
    const card = toResolvedCard(raw, id, sets);
    return {
      ...card,
      setCode: await setCodeForCardId(card.id),
      finishes: finishesFromCard(raw),
    };
  } catch {
    return { id, name: id };
  }
}

function normalize(value: string) {
  return value.trim().toLowerCase();
}

function looksLikeCardNumber(token: string) {
  return /^(?:[a-z]{1,5})?\d{1,3}[a-z]?$/i.test(token) || /\d/.test(token);
}

function localIdMatches(localId: string | undefined, query: string) {
  if (!localId) return false;
  const cardNumber = localId.toLowerCase();
  const wanted = query.toLowerCase();
  if (cardNumber === wanted) return true;
  if (/^\d+$/.test(cardNumber) && /^\d+$/.test(wanted)) {
    return String(Number(cardNumber)) === String(Number(wanted));
  }
  return cardNumber.includes(wanted);
}

function cardSetLabel(card: TcgdexCard, sets: TcgdexSetBrief[]) {
  const id = card.id ?? "";
  const setId = card.set?.id ?? setIdFromCardId(id, sets) ?? "";
  const setName =
    card.set?.name ?? sets.find((set) => set.id === setId)?.name ?? "";
  return { setId, setName };
}

function tokenMatchesCard(
  token: string,
  card: TcgdexCard,
  sets: TcgdexSetBrief[],
) {
  const wanted = normalize(token);
  const name = normalize(card.name ?? "");
  const { setId, setName } = cardSetLabel(card, sets);

  return (
    name.includes(wanted) ||
    normalize(setName).includes(wanted) ||
    normalize(setId).includes(wanted) ||
    localIdMatches(card.localId, token)
  );
}

function uniqueCards(groups: TcgdexCard[][]) {
  const seen = new Set<string>();
  const cards: TcgdexCard[] = [];

  for (const group of groups) {
    for (const card of group) {
      const id = card.id ?? `${card.name}-${card.localId}`;
      if (seen.has(id)) continue;
      seen.add(id);
      cards.push(card);
    }
  }

  return cards;
}

function sortCards(cards: TcgdexCard[], tokens: string[], sets: TcgdexSetBrief[]) {
  const query = tokens.join(" ");
  return [...cards].sort((a, b) => {
    const aName = normalize(a.name ?? "");
    const bName = normalize(b.name ?? "");
    const aNameHits = tokens.filter((token) => aName.includes(token)).length;
    const bNameHits = tokens.filter((token) => bName.includes(token)).length;
    if (aNameHits !== bNameHits) return bNameHits - aNameHits;

    const aExact = aName === query ? 0 : aName.startsWith(query) ? 1 : 2;
    const bExact = bName === query ? 0 : bName.startsWith(query) ? 1 : 2;
    if (aExact !== bExact) return aExact - bExact;

    const aSet = normalize(cardSetLabel(a, sets).setName);
    const bSet = normalize(cardSetLabel(b, sets).setName);
    return aSet.localeCompare(bSet) || aName.localeCompare(bName);
  });
}

async function finishSearch(
  cards: TcgdexCard[],
  sets: TcgdexSetBrief[],
  tokens: string[],
  pocketSetIds: Set<string>,
): Promise<CardSearchResult> {
  const matched = cards.filter(
    (card) =>
      !isPocketCard(card, sets, pocketSetIds) &&
      tokens.every((token) => tokenMatchesCard(token, card, sets)),
  );
  const sorted = sortCards(matched, tokens, sets);

  return {
    cards: await withSetCodes(
      sorted
        .slice(0, SEARCH_LIMIT)
        .map((card) => toResolvedCard(card, card.id ?? tokens.join(" "), sets)),
    ),
    total: sorted.length,
  };
}

export async function searchCards(query: string): Promise<CardSearchResult> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return { cards: [], total: 0 };

  try {
    const sets = await getSets();
    const pocketSetIds = await getPocketSetIds();
    const searchableSets = physicalSets(sets, pocketSetIds);

    if (trimmed.includes("-")) {
      const card = await fetchCard(trimmed);
      const pocketId = setIdFromCardId(card.id, sets);
      if (
        (card.name !== trimmed || card.image) &&
        !(pocketId && pocketSetIds.has(pocketId))
      ) {
        return { cards: await withSetCodes([card]), total: 1 };
      }
    }

    const tokens = trimmed.split(/\s+/).map(normalize).filter(Boolean);
    const fullQuery = tokens.join(" ");
    const setTokens = tokens.filter((token) =>
      searchableSets.some(
        (set) =>
          normalize(set.name).includes(token) || normalize(set.id).includes(token),
      ),
    );
    const nameTokens = tokens.filter((token) => !setTokens.includes(token));
    const searches: Promise<TcgdexCard[]>[] = [
      fetchCardList({ name: fullQuery }),
      fetchCardList({ set: fullQuery }),
    ];

    for (const token of tokens) {
      searches.push(fetchCardList({ name: token }));
      if (looksLikeCardNumber(token)) {
        searches.push(fetchCardList({ localId: token }));
      }
    }

    if (setTokens.length > 0) {
      searches.push(fetchCardList({ set: setTokens.join(" ") }));
    }

    if (nameTokens.length > 0 && setTokens.length > 0) {
      searches.push(
        fetchCardList({
          name: nameTokens.join(" "),
          set: setTokens.join(" "),
        }),
      );
    }

    if (nameTokens.length > 0) {
      searches.push(fetchCardList({ name: nameTokens.join(" ") }));
    }

    return await finishSearch(
      uniqueCards(await Promise.all(searches)),
      sets,
      tokens,
      pocketSetIds,
    );
  } catch {
    return { cards: [], total: 0 };
  }
}
