import "server-only";

import { CARD_FINISHES, type CardFinish } from "./card-finish";
import { getDb } from "./db";
import type { ResolvedCard } from "./tcgdex";

const PRIZE_PACK_SET_ID = 5500194;
const PRIZE_PACK_SET_CODE = "PP";
const PRIZE_PACK_SET_NAME = "Prize Pack Series Cards";
const PAGE_SIZE = 200;
const CACHE_MS = 7 * 24 * 60 * 60 * 1000;
const ID_PREFIX = "tcgapi-";

type PrizePackRow = {
  id: string;
  name: string;
  set_name: string | null;
  set_code: string | null;
  local_id: string | null;
  image: string | null;
  finishes: string;
};

type TcgApiCard = {
  id?: number | string;
  name?: string;
  number?: string | null;
  rarity?: string | null;
  image_url?: string | null;
  product_type?: string | null;
  foil_only?: number | boolean | null;
  set_name?: string | null;
};

type TcgApiListResponse = {
  data?: TcgApiCard[];
  meta?: { has_more?: boolean; total?: number };
  error?: { message?: string };
};

let syncPromise: Promise<string | null> | null = null;

export function isPrizePackCardId(cardId: string) {
  return cardId.startsWith(ID_PREFIX);
}

function apiKey() {
  return process.env.TCGAPI_KEY?.trim() || "";
}

function isCosmosHolo(card: TcgApiCard) {
  return /\(cosmos holo\)/i.test(card.name ?? "");
}

function finishesFromCard(card: TcgApiCard): CardFinish[] {
  if (card.foil_only || isCosmosHolo(card)) return ["holo"];
  return CARD_FINISHES.filter((finish) => finish === "normal" || finish === "holo");
}

function cleanName(name: string, number?: string | null) {
  const cosmos = isCosmosHolo({ name });
  let trimmed = name.trim().replace(/\s*\(Cosmos Holo\)\s*$/i, "");
  if (number) {
    const escaped = number.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    trimmed = trimmed.replace(
      new RegExp(`\\s+-\\s+(?:[A-Z0-9]{1,5}\\s+)?${escaped}$`, "i"),
      "",
    );
  }
  trimmed = trimmed.trim() || name.trim();
  return cosmos ? `${trimmed} (Cosmos Holo)` : trimmed;
}

function isCodeCard(card: TcgApiCard) {
  const name = card.name?.trim() ?? "";
  return card.rarity === "Code Card" || /^code card\b/i.test(name);
}

function toResolvedCard(row: PrizePackRow): ResolvedCard {
  let finishes: CardFinish[] = [];
  try {
    finishes = (JSON.parse(row.finishes) as string[]).filter((finish) =>
      CARD_FINISHES.includes(finish as CardFinish),
    ) as CardFinish[];
  } catch {
    finishes = [];
  }

  return {
    id: row.id,
    name: row.name,
    set: row.set_name ?? PRIZE_PACK_SET_NAME,
    setCode: row.set_code ?? PRIZE_PACK_SET_CODE,
    localId: row.local_id ?? undefined,
    image: row.image ?? undefined,
    finishes,
  };
}

function cachedCount() {
  const row = getDb()
    .prepare(`SELECT COUNT(*) AS n FROM prize_pack_cards`)
    .get() as { n: number };
  return row.n;
}

function syncedAt() {
  const row = getDb()
    .prepare(`SELECT value FROM catalog_meta WHERE key = ?`)
    .get("prize_pack_synced_at") as { value: string } | undefined;
  return row?.value ? Date.parse(row.value) : 0;
}

function cacheIsFresh() {
  return cachedCount() > 0 && Date.now() - syncedAt() < CACHE_MS;
}

async function fetchPrizePackPage(page: number) {
  const url = new URL(
    `https://api.tcgapi.dev/v1/sets/${PRIZE_PACK_SET_ID}/cards`,
  );
  url.searchParams.set("type", "Cards");
  url.searchParams.set("page", String(page));
  url.searchParams.set("per_page", String(PAGE_SIZE));

  const response = await fetch(url, {
    headers: { "X-API-Key": apiKey() },
    cache: "no-store",
  });

  if (response.status === 401 || response.status === 402) {
    throw new Error("The TCG API key was rejected. Check TCGAPI_KEY and try again.");
  }
  if (response.status === 429) {
    throw new Error("Prize pack search hit today's request limit. Try again later.");
  }
  if (!response.ok) {
    throw new Error("Could not load prize pack cards.");
  }

  return (await response.json()) as TcgApiListResponse;
}

async function syncPrizePackCatalog() {
  if (!apiKey()) {
    return cachedCount() > 0
      ? null
      : "Prize pack cards need TCGAPI_KEY in .env.local.";
  }
  if (cacheIsFresh()) return null;

  const cards: TcgApiCard[] = [];
  for (let page = 1; page <= 10; page += 1) {
    const payload = await fetchPrizePackPage(page);
    cards.push(...(payload.data ?? []));
    if (!payload.meta?.has_more) break;
  }

  const now = new Date().toISOString();
  const db = getDb();
  db.exec("BEGIN");
  try {
    db.exec("DELETE FROM prize_pack_cards");
    const insert = db.prepare(
      `INSERT INTO prize_pack_cards (
         id, name, set_name, set_code, local_id, image, finishes, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    for (const card of cards) {
      if (!card.id || isCodeCard(card)) continue;
      if (card.product_type && card.product_type !== "Cards") continue;
      const number = card.number?.trim() || null;
      insert.run(
        `${ID_PREFIX}${card.id}`,
        cleanName(card.name?.trim() || "Prize pack card", number),
        card.set_name?.trim() || PRIZE_PACK_SET_NAME,
        PRIZE_PACK_SET_CODE,
        number,
        card.image_url?.trim() || null,
        JSON.stringify(finishesFromCard(card)),
        now,
      );
    }

    db.prepare(
      `INSERT INTO catalog_meta (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    ).run("prize_pack_synced_at", now);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  return null;
}

export async function ensurePrizePackCatalog() {
  if (cacheIsFresh()) return null;
  if (!syncPromise) {
    syncPromise = syncPrizePackCatalog()
      .catch((error: unknown) => {
        if (cachedCount() > 0) return null;
        return error instanceof Error
          ? error.message
          : "Could not load prize pack cards.";
      })
      .finally(() => {
        syncPromise = null;
      });
  }
  return syncPromise;
}

function normalize(value: string) {
  return value.trim().toLowerCase();
}

function localIdMatches(localId: string | undefined, query: string) {
  if (!localId) return false;
  const cardNumber = localId.toLowerCase();
  const wanted = query.toLowerCase();
  if (cardNumber === wanted) return true;
  if (cardNumber.includes(wanted)) return true;
  const bare = cardNumber.split("/")[0] ?? cardNumber;
  if (/^\d+$/.test(bare) && /^\d+$/.test(wanted)) {
    return String(Number(bare)) === String(Number(wanted));
  }
  return false;
}

function tokenMatches(token: string, card: ResolvedCard) {
  const wanted = normalize(token);
  return (
    normalize(card.name).includes(wanted) ||
    normalize(card.set ?? "").includes(wanted) ||
    normalize(card.setCode ?? "").includes(wanted) ||
    localIdMatches(card.localId, token) ||
    (wanted === "prize" || wanted === "pack" || wanted === "prizepack")
  );
}

export async function searchPrizePackCards(query: string) {
  const notice = await ensurePrizePackCatalog();
  const tokens = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  if (tokens.length === 0) return { cards: [] as ResolvedCard[], notice };

  const rows = getDb()
    .prepare(
      `SELECT id, name, set_name, set_code, local_id, image, finishes
       FROM prize_pack_cards
       ORDER BY name COLLATE NOCASE, local_id COLLATE NOCASE`,
    )
    .all() as PrizePackRow[];

  const cards = rows
    .map(toResolvedCard)
    .filter((card) => tokens.every((token) => tokenMatches(token, card)));

  return { cards, notice };
}

export async function fetchPrizePackCard(cardId: string): Promise<ResolvedCard> {
  await ensurePrizePackCatalog();
  const row = getDb()
    .prepare(
      `SELECT id, name, set_name, set_code, local_id, image, finishes
       FROM prize_pack_cards WHERE id = ?`,
    )
    .get(cardId) as PrizePackRow | undefined;

  if (row) return toResolvedCard(row);
  return { id: cardId, name: cardId, set: PRIZE_PACK_SET_NAME, setCode: PRIZE_PACK_SET_CODE };
}

export function prizePackSetCode(cardId: string) {
  return isPrizePackCardId(cardId) ? PRIZE_PACK_SET_CODE : undefined;
}
