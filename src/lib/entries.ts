import "server-only";

import { randomUUID } from "node:crypto";
import { isCardFinish, type CardFinish } from "./card-finish";
import { getDb } from "./db";
import { currentMonthKey } from "./money";

export type EntryKind = "trade" | "purchase" | "sale";
export type ItemDirection = "gave" | "got";

export type EntryCardInput = {
  cardId: string;
  name: string;
  image?: string;
  localId?: string;
  setCode?: string;
  finish?: CardFinish;
  quantity: number;
};

export type EntryCustomInput = {
  name: string;
  quantity: number;
};

export type EntrySealedInput = {
  productId: string;
  name: string;
  image?: string;
  set?: string;
  quantity: number;
};

export type CreateEntryInput = {
  kind: EntryKind;
  tradedOn: string;
  counterparty: string;
  place: string;
  notes: string;
  gaveCards: EntryCardInput[];
  gotCards: EntryCardInput[];
  gaveCustom: EntryCustomInput[];
  gotCustom: EntryCustomInput[];
  gaveSealed: EntrySealedInput[];
  gotSealed: EntrySealedInput[];
  cashGave: number;
  cashGot: number;
};

export type EntryItem = {
  id: string;
  kind: "card" | "cash" | "custom" | "sealed";
  direction: ItemDirection;
  cardId: string | null;
  cardName: string | null;
  cardImage: string | null;
  localId: string | null;
  finish: string | null;
  quantity: number;
  cashAmount: number | null;
};

export type LedgerEntry = {
  id: string;
  kind: EntryKind;
  tradedOn: string;
  counterparty: string | null;
  place: string | null;
  notes: string | null;
  items: EntryItem[];
};

export type BinderCard = {
  id: string;
  cardId: string;
  cardName: string | null;
  cardImage: string | null;
  localId: string | null;
  finish: string | null;
  hidden: boolean;
  status: "for_trade" | "traded" | "received";
  quantity: number;
  tradeId: string | null;
  createdAt: string;
};

type TradeRow = {
  id: string;
  kind: EntryKind;
  traded_on: string;
  counterparty: string | null;
  place: string | null;
  notes: string | null;
};

type ItemRow = {
  id: string;
  kind: "card" | "cash" | "custom" | "sealed";
  direction: ItemDirection;
  card_id: string | null;
  card_name: string | null;
  card_image: string | null;
  local_id: string | null;
  finish: string | null;
  quantity: number;
  cash_amount: number | null;
};

function isEntryKind(value: string): value is EntryKind {
  return value === "trade" || value === "purchase" || value === "sale";
}

function cleanFinish(value?: string | null) {
  const finish = value?.trim();
  return finish && isCardFinish(finish) ? finish : undefined;
}

function finishKey(value?: string | null) {
  return cleanFinish(value) ?? "";
}

function cleanCards(cards: EntryCardInput[]) {
  return cards
    .map((card) => ({
      cardId: card.cardId.trim(),
      name: card.name.trim() || card.cardId.trim(),
      image: card.image?.trim() || undefined,
      localId: card.localId?.trim() || undefined,
      finish: cleanFinish(card.finish),
      quantity: Math.max(1, Math.floor(card.quantity || 1)),
    }))
    .filter((card) => card.cardId);
}

function cleanCustom(items: EntryCustomInput[]) {
  return items
    .map((item) => ({
      name: item.name.trim(),
      quantity: Math.max(1, Math.floor(item.quantity || 1)),
    }))
    .filter((item) => item.name);
}

function cleanSealed(items: EntrySealedInput[]) {
  return items
    .map((item) => ({
      productId: item.productId.trim(),
      name: item.name.trim() || item.productId.trim(),
      image: item.image?.trim() || undefined,
      set: item.set?.trim() || undefined,
      quantity: Math.max(1, Math.floor(item.quantity || 1)),
    }))
    .filter((item) => item.productId);
}

export function validateEntry(input: CreateEntryInput) {
  if (!isEntryKind(input.kind)) return "Choose trade, purchase, or sale.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.tradedOn)) return "Enter a valid date.";

  const gaveCards = cleanCards(input.gaveCards);
  const gotCards = cleanCards(input.gotCards);
  const gaveCustom = cleanCustom(input.gaveCustom);
  const gotCustom = cleanCustom(input.gotCustom);
  const gaveSealed = cleanSealed(input.gaveSealed ?? []);
  const gotSealed = cleanSealed(input.gotSealed ?? []);
  const cashGave = input.cashGave > 0 ? input.cashGave : 0;
  const cashGot = input.cashGot > 0 ? input.cashGot : 0;

  if (input.kind === "purchase") {
    if (gotCards.length === 0 && gotCustom.length === 0 && gotSealed.length === 0) {
      return "Add at least one card, sealed product, or custom item you bought.";
    }
    if (cashGave <= 0) return "Enter the cash you paid.";
  } else if (input.kind === "sale") {
    if (gaveCards.length === 0 && gaveCustom.length === 0 && gaveSealed.length === 0) {
      return "Add at least one card, sealed product, or custom item you sold.";
    }
    if (cashGot <= 0) return "Enter the cash you received.";
  } else if (
    gaveCards.length === 0 &&
    gotCards.length === 0 &&
    gaveCustom.length === 0 &&
    gotCustom.length === 0 &&
    gaveSealed.length === 0 &&
    gotSealed.length === 0 &&
    cashGave <= 0 &&
    cashGot <= 0
  ) {
    return "Add at least one card, sealed product, custom item, or cash amount.";
  }

  return null;
}

function insertCardItem(
  tradeId: string,
  direction: ItemDirection,
  card: EntryCardInput,
) {
  getDb()
    .prepare(
      `INSERT INTO trade_items (
         id, trade_id, kind, direction, card_id, card_name, card_image, local_id, finish, quantity, cash_amount
       ) VALUES (?, ?, 'card', ?, ?, ?, ?, ?, ?, ?, NULL)`,
    )
    .run(
      randomUUID(),
      tradeId,
      direction,
      card.cardId,
      card.name,
      card.image ?? null,
      card.localId ?? null,
      card.finish ?? null,
      card.quantity,
    );
}

function insertSealedItem(
  tradeId: string,
  direction: ItemDirection,
  item: EntrySealedInput,
) {
  getDb()
    .prepare(
      `INSERT INTO trade_items (
         id, trade_id, kind, direction, card_id, card_name, card_image, local_id, quantity, cash_amount
       ) VALUES (?, ?, 'sealed', ?, ?, ?, ?, ?, ?, NULL)`,
    )
    .run(
      randomUUID(),
      tradeId,
      direction,
      item.productId,
      item.name,
      item.image ?? null,
      item.set ?? null,
      item.quantity,
    );
}

function insertCustomItem(
  tradeId: string,
  direction: ItemDirection,
  item: EntryCustomInput,
) {
  getDb()
    .prepare(
      `INSERT INTO trade_items (
         id, trade_id, kind, direction, card_id, card_name, quantity, cash_amount
       ) VALUES (?, ?, 'custom', ?, NULL, ?, ?, NULL)`,
    )
    .run(randomUUID(), tradeId, direction, item.name, item.quantity);
}

function insertCashItem(tradeId: string, direction: ItemDirection, amount: number) {
  getDb()
    .prepare(
      `INSERT INTO trade_items (
         id, trade_id, kind, direction, card_id, card_name, quantity, cash_amount
       ) VALUES (?, ?, 'cash', ?, NULL, 'Cash', 1, ?)`,
    )
    .run(randomUUID(), tradeId, direction, amount);
}

function addBinderCard(
  userId: string,
  tradeId: string,
  card: EntryCardInput,
  status: "traded" | "received",
) {
  getDb()
    .prepare(
      `INSERT INTO binder_cards (
         id, user_id, card_id, card_name, card_image, local_id, finish, status, quantity, trade_id, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      randomUUID(),
      userId,
      card.cardId,
      card.name,
      card.image ?? null,
      card.localId ?? null,
      card.finish ?? null,
      status,
      card.quantity,
      tradeId,
      new Date().toISOString(),
    );
}

function markCardsTraded(userId: string, tradeId: string, card: EntryCardInput) {
  const existing = getDb()
    .prepare(
      `SELECT id FROM binder_cards
       WHERE user_id = ? AND card_id = ? AND status = 'for_trade'
         AND COALESCE(finish, '') = ?
       LIMIT 1`,
    )
    .get(userId, card.cardId, finishKey(card.finish)) as { id: string } | undefined;

  if (existing) {
    getDb()
      .prepare(
        `UPDATE binder_cards
         SET status = 'traded', trade_id = ?, card_name = ?, card_image = ?, local_id = ?, finish = ?
         WHERE id = ?`,
      )
      .run(
        tradeId,
        card.name,
        card.image ?? null,
        card.localId ?? null,
        card.finish ?? null,
        existing.id,
      );
    return;
  }

  addBinderCard(userId, tradeId, card, "traded");
}

function applyEntryItems(
  userId: string,
  tradeId: string,
  input: CreateEntryInput,
) {
  const gaveCards = cleanCards(input.gaveCards);
  const gotCards = cleanCards(input.gotCards);
  const gaveCustom = cleanCustom(input.gaveCustom);
  const gotCustom = cleanCustom(input.gotCustom);
  const gaveSealed = cleanSealed(input.gaveSealed ?? []);
  const gotSealed = cleanSealed(input.gotSealed ?? []);
  const cashGave = input.cashGave > 0 ? input.cashGave : 0;
  const cashGot = input.cashGot > 0 ? input.cashGot : 0;

  for (const card of gaveCards) {
    insertCardItem(tradeId, "gave", card);
    markCardsTraded(userId, tradeId, card);
  }
  for (const card of gotCards) {
    insertCardItem(tradeId, "got", card);
    addBinderCard(userId, tradeId, card, "received");
  }
  for (const item of gaveSealed) insertSealedItem(tradeId, "gave", item);
  for (const item of gotSealed) insertSealedItem(tradeId, "got", item);
  for (const item of gaveCustom) insertCustomItem(tradeId, "gave", item);
  for (const item of gotCustom) insertCustomItem(tradeId, "got", item);
  if (cashGave > 0) insertCashItem(tradeId, "gave", cashGave);
  if (cashGot > 0) insertCashItem(tradeId, "got", cashGot);
}

function reverseBinderForTrade(userId: string, tradeId: string) {
  const db = getDb();
  db.prepare(
    `DELETE FROM binder_cards
     WHERE user_id = ? AND trade_id = ? AND status = 'received'`,
  ).run(userId, tradeId);
  db.prepare(
    `UPDATE binder_cards
     SET status = 'for_trade', trade_id = NULL
     WHERE user_id = ? AND trade_id = ? AND status = 'traded'`,
  ).run(userId, tradeId);
}

export function createEntry(userId: string, input: CreateEntryInput) {
  const error = validateEntry(input);
  if (error) throw new Error(error);

  const tradeId = randomUUID();
  const db = getDb();

  db.exec("BEGIN");
  try {
    db.prepare(
      `INSERT INTO trades (id, user_id, kind, traded_on, counterparty, place, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      tradeId,
      userId,
      input.kind,
      input.tradedOn,
      input.counterparty.trim() || null,
      input.place.trim() || null,
      input.notes.trim() || null,
      new Date().toISOString(),
    );

    applyEntryItems(userId, tradeId, input);
    db.exec("COMMIT");
  } catch (caught) {
    db.exec("ROLLBACK");
    throw caught;
  }

  return tradeId;
}

export function updateEntry(
  userId: string,
  tradeId: string,
  input: CreateEntryInput,
) {
  const existing = getEntry(userId, tradeId);
  if (!existing) throw new Error("Entry not found.");

  const nextInput = { ...input, kind: existing.kind };
  const error = validateEntry(nextInput);
  if (error) throw new Error(error);

  const db = getDb();
  db.exec("BEGIN");
  try {
    reverseBinderForTrade(userId, tradeId);
    db.prepare(`DELETE FROM trade_items WHERE trade_id = ?`).run(tradeId);
    db.prepare(
      `UPDATE trades
       SET traded_on = ?, counterparty = ?, place = ?, notes = ?
       WHERE id = ? AND user_id = ?`,
    ).run(
      nextInput.tradedOn,
      nextInput.counterparty.trim() || null,
      nextInput.place.trim() || null,
      nextInput.notes.trim() || null,
      tradeId,
      userId,
    );
    applyEntryItems(userId, tradeId, nextInput);
    db.exec("COMMIT");
  } catch (caught) {
    db.exec("ROLLBACK");
    throw caught;
  }
}

export function deleteEntry(userId: string, tradeId: string) {
  const existing = getEntry(userId, tradeId);
  if (!existing) throw new Error("Entry not found.");

  const db = getDb();
  db.exec("BEGIN");
  try {
    reverseBinderForTrade(userId, tradeId);
    db.prepare(`DELETE FROM trades WHERE id = ? AND user_id = ?`).run(
      tradeId,
      userId,
    );
    db.exec("COMMIT");
  } catch (caught) {
    db.exec("ROLLBACK");
    throw caught;
  }
}

function itemsForTrade(tradeId: string): EntryItem[] {
  const rows = getDb()
    .prepare(
      `SELECT id, kind, direction, card_id, card_name, card_image, local_id, finish, quantity, cash_amount
       FROM trade_items WHERE trade_id = ?`,
    )
    .all(tradeId) as ItemRow[];

  return rows.map((row) => ({
    id: row.id,
    kind:
      row.kind === "cash" || row.kind === "custom" || row.kind === "sealed"
        ? row.kind
        : "card",
    direction: row.direction,
    cardId: row.card_id,
    cardName: row.card_name,
    cardImage: row.card_image,
    localId: row.local_id,
    finish: row.finish,
    quantity: row.quantity,
    cashAmount: row.cash_amount,
  }));
}

function toEntry(row: TradeRow): LedgerEntry {
  return {
    id: row.id,
    kind: isEntryKind(row.kind) ? row.kind : "trade",
    tradedOn: row.traded_on,
    counterparty: row.counterparty,
    place: row.place,
    notes: row.notes,
    items: itemsForTrade(row.id),
  };
}

export function listEntries(userId: string, kind?: EntryKind) {
  const rows = (
    kind
      ? getDb()
          .prepare(
            `SELECT id, kind, traded_on, counterparty, place, notes
             FROM trades WHERE user_id = ? AND kind = ?
             ORDER BY traded_on DESC, created_at DESC`,
          )
          .all(userId, kind)
      : getDb()
          .prepare(
            `SELECT id, kind, traded_on, counterparty, place, notes
             FROM trades WHERE user_id = ?
             ORDER BY traded_on DESC, created_at DESC`,
          )
          .all(userId)
  ) as TradeRow[];

  return rows.map(toEntry);
}

export function getEntry(userId: string, tradeId: string) {
  const row = getDb()
    .prepare(
      `SELECT id, kind, traded_on, counterparty, place, notes
       FROM trades WHERE id = ? AND user_id = ?`,
    )
    .get(tradeId, userId) as TradeRow | undefined;

  return row ? toEntry(row) : null;
}

export type MonthSpend = {
  month: string;
  spent: number;
  returned: number;
  net: number;
};

export type SpendStats = {
  monthSpent: number;
  monthReturned: number;
  monthNet: number;
  lifetimeSpent: number;
  lifetimeReturned: number;
  lifetimeNet: number;
  entryCount: number;
  months: MonthSpend[];
};

export function spendStats(userId: string): SpendStats {
  const rows = getDb()
    .prepare(
      `SELECT
         substr(trades.traded_on, 1, 7) AS month,
         COALESCE(SUM(CASE WHEN trade_items.direction = 'gave' THEN trade_items.cash_amount ELSE 0 END), 0) AS spent,
         COALESCE(SUM(CASE WHEN trade_items.direction = 'got' THEN trade_items.cash_amount ELSE 0 END), 0) AS returned
       FROM trades
       LEFT JOIN trade_items
         ON trade_items.trade_id = trades.id AND trade_items.kind = 'cash'
       WHERE trades.user_id = ?
       GROUP BY month
       ORDER BY month DESC`,
    )
    .all(userId) as { month: string; spent: number; returned: number }[];

  const months = rows
    .map((row) => ({
      month: row.month,
      spent: row.spent,
      returned: row.returned,
      net: row.spent - row.returned,
    }))
    .filter((row) => row.spent > 0 || row.returned > 0);

  const lifetimeSpent = months.reduce((sum, row) => sum + row.spent, 0);
  const lifetimeReturned = months.reduce((sum, row) => sum + row.returned, 0);
  const thisMonth = months.find((row) => row.month === currentMonthKey());
  const entryCount = (
    getDb()
      .prepare(`SELECT COUNT(*) AS count FROM trades WHERE user_id = ?`)
      .get(userId) as { count: number }
  ).count;

  return {
    monthSpent: thisMonth?.spent ?? 0,
    monthReturned: thisMonth?.returned ?? 0,
    monthNet: thisMonth?.net ?? 0,
    lifetimeSpent,
    lifetimeReturned,
    lifetimeNet: lifetimeSpent - lifetimeReturned,
    entryCount,
    months,
  };
}

export function listBinderCards(
  userId: string,
  status: BinderCard["status"],
  options?: { includeHidden?: boolean },
) {
  const includeHidden = options?.includeHidden !== false;
  const rows = getDb()
    .prepare(
      `SELECT id, card_id, card_name, card_image, local_id, finish, hidden, status, quantity, trade_id, created_at
       FROM binder_cards
       WHERE user_id = ? AND status = ?
         AND (? = 1 OR hidden = 0)
       ORDER BY created_at DESC`,
    )
    .all(userId, status, includeHidden ? 1 : 0) as {
    id: string;
    card_id: string;
    card_name: string | null;
    card_image: string | null;
    local_id: string | null;
    finish: string | null;
    hidden: number;
    status: BinderCard["status"];
    quantity: number;
    trade_id: string | null;
    created_at: string;
  }[];

  return rows.map((row) => ({
    id: row.id,
    cardId: row.card_id,
    cardName: row.card_name,
    cardImage: row.card_image,
    localId: row.local_id,
    finish: row.finish,
    hidden: Boolean(row.hidden),
    status: row.status,
    quantity: row.quantity,
    tradeId: row.trade_id,
    createdAt: row.created_at,
  }));
}

export function addCardToForTrade(
  userId: string,
  card: {
    cardId: string;
    name: string;
    image?: string;
    localId?: string;
    finish?: string;
  },
) {
  const cardId = card.cardId.trim();
  const name = card.name.trim() || cardId;
  const finish = cleanFinish(card.finish);
  if (!cardId) throw new Error("Choose a card to add.");

  const existing = getDb()
    .prepare(
      `SELECT id, quantity FROM binder_cards
       WHERE user_id = ? AND card_id = ? AND status = 'for_trade'
         AND COALESCE(finish, '') = ?
       LIMIT 1`,
    )
    .get(userId, cardId, finishKey(finish)) as
    | { id: string; quantity: number }
    | undefined;

  if (existing) {
    getDb()
      .prepare(
        `UPDATE binder_cards
         SET quantity = ?, card_name = ?, card_image = ?, local_id = ?, finish = ?
         WHERE id = ?`,
      )
      .run(
        existing.quantity + 1,
        name,
        card.image?.trim() || null,
        card.localId?.trim() || null,
        finish ?? null,
        existing.id,
      );
    return existing.id;
  }

  const id = randomUUID();
  getDb()
    .prepare(
      `INSERT INTO binder_cards (
         id, user_id, card_id, card_name, card_image, local_id, finish, status, quantity, trade_id, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, 'for_trade', 1, NULL, ?)`,
    )
    .run(
      id,
      userId,
      cardId,
      name,
      card.image?.trim() || null,
      card.localId?.trim() || null,
      finish ?? null,
      new Date().toISOString(),
    );
  return id;
}

export function removeForTradeCard(userId: string, binderId: string) {
  const card = getBinderCard(userId, binderId);
  if (!card) throw new Error("Card not found.");
  if (card.status !== "for_trade") {
    throw new Error("Only For trade cards can be removed here.");
  }

  getDb()
    .prepare(`DELETE FROM binder_cards WHERE id = ? AND user_id = ?`)
    .run(binderId, userId);
}

export function moveReceivedCardToForTrade(userId: string, binderId: string) {
  const card = getBinderCard(userId, binderId);
  if (!card) throw new Error("Card not found.");
  if (card.status !== "received") {
    throw new Error("Only received cards can move to For trade.");
  }

  const existing = getDb()
    .prepare(
      `SELECT id, quantity FROM binder_cards
       WHERE user_id = ? AND card_id = ? AND status = 'for_trade'
         AND COALESCE(finish, '') = ?
       LIMIT 1`,
    )
    .get(userId, card.cardId, finishKey(card.finish)) as
    | { id: string; quantity: number }
    | undefined;

  const db = getDb();
  db.exec("BEGIN");
  try {
    if (existing) {
      db.prepare(`UPDATE binder_cards SET quantity = ? WHERE id = ?`).run(
        existing.quantity + card.quantity,
        existing.id,
      );
      db.prepare(`DELETE FROM binder_cards WHERE id = ? AND user_id = ?`).run(
        binderId,
        userId,
      );
    } else {
      db.prepare(
        `UPDATE binder_cards
         SET status = 'for_trade'
         WHERE id = ? AND user_id = ?`,
      ).run(binderId, userId);
    }
    db.exec("COMMIT");
  } catch (caught) {
    db.exec("ROLLBACK");
    throw caught;
  }

  return existing?.id ?? binderId;
}

export function getVisibleBinderCard(ownerId: string, binderId: string) {
  const card = getBinderCard(ownerId, binderId);
  if (!card || card.hidden) return null;
  return card;
}

export function getBinderCard(userId: string, binderId: string) {
  const row = getDb()
    .prepare(
      `SELECT id, card_id, card_name, card_image, local_id, finish, hidden, status, quantity, trade_id, created_at
       FROM binder_cards WHERE id = ? AND user_id = ?`,
    )
    .get(binderId, userId) as
    | {
        id: string;
        card_id: string;
        card_name: string | null;
        card_image: string | null;
        local_id: string | null;
        finish: string | null;
        hidden: number;
        status: BinderCard["status"];
        quantity: number;
        trade_id: string | null;
        created_at: string;
      }
    | undefined;

  if (!row) return null;
  return {
    id: row.id,
    cardId: row.card_id,
    cardName: row.card_name,
    cardImage: row.card_image,
    localId: row.local_id,
    finish: row.finish,
    hidden: Boolean(row.hidden),
    status: row.status,
    quantity: row.quantity,
    tradeId: row.trade_id,
    createdAt: row.created_at,
  };
}

export function setBinderCardHidden(
  userId: string,
  binderId: string,
  hidden: boolean,
) {
  const card = getBinderCard(userId, binderId);
  if (!card) throw new Error("Card not found.");

  getDb()
    .prepare(
      `UPDATE binder_cards SET hidden = ? WHERE id = ? AND user_id = ?`,
    )
    .run(hidden ? 1 : 0, binderId, userId);
}

export function setBinderCardFinish(
  userId: string,
  binderId: string,
  finishValue: string,
) {
  const card = getBinderCard(userId, binderId);
  if (!card) throw new Error("Card not found.");
  const finish = cleanFinish(finishValue);
  if (!finish) throw new Error("Choose a finish.");

  const existing = getDb()
    .prepare(
      `SELECT id, quantity FROM binder_cards
       WHERE user_id = ? AND card_id = ? AND status = ? AND COALESCE(finish, '') = ?
         AND id != ?
       LIMIT 1`,
    )
    .get(userId, card.cardId, card.status, finish, binderId) as
    | { id: string; quantity: number }
    | undefined;

  const db = getDb();
  db.exec("BEGIN");
  try {
    if (existing) {
      db.prepare(`UPDATE binder_cards SET quantity = ? WHERE id = ?`).run(
        existing.quantity + card.quantity,
        existing.id,
      );
      db.prepare(`DELETE FROM binder_cards WHERE id = ? AND user_id = ?`).run(
        binderId,
        userId,
      );
    } else {
      db.prepare(
        `UPDATE binder_cards SET finish = ? WHERE id = ? AND user_id = ?`,
      ).run(finish, binderId, userId);
    }
    db.exec("COMMIT");
  } catch (caught) {
    db.exec("ROLLBACK");
    throw caught;
  }

  return existing?.id ?? binderId;
}

export function entryKindLabel(kind: EntryKind) {
  if (kind === "purchase") return "Purchase";
  if (kind === "sale") return "Sale";
  return "Trade";
}
