"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import {
  createEntry,
  deleteEntry,
  getEntry,
  updateEntry,
  validateEntry,
  type CreateEntryInput,
  type EntryCardInput,
  type EntryCustomInput,
  type EntryKind,
  type EntrySealedInput,
} from "@/lib/entries";
import { parseMoney } from "@/lib/money";

export type EntryFormState = {
  error?: string;
};

function readCards(value: FormDataEntryValue | null): EntryCardInput[] {
  if (typeof value !== "string" || !value) return [];
  try {
    const parsed = JSON.parse(value) as EntryCardInput[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readCustom(value: FormDataEntryValue | null): EntryCustomInput[] {
  if (typeof value !== "string" || !value) return [];
  try {
    const parsed = JSON.parse(value) as EntryCustomInput[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readSealed(value: FormDataEntryValue | null): EntrySealedInput[] {
  if (typeof value !== "string" || !value) return [];
  try {
    const parsed = JSON.parse(value) as EntrySealedInput[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readKind(value: FormDataEntryValue | null): EntryKind {
  return value === "purchase" || value === "sale" ? value : "trade";
}

function readEntryInput(formData: FormData): CreateEntryInput {
  const kind = readKind(formData.get("kind"));
  return {
    kind,
    tradedOn: String(formData.get("tradedOn") ?? ""),
    counterparty: String(formData.get("counterparty") ?? ""),
    place: String(formData.get("place") ?? ""),
    notes: String(formData.get("notes") ?? ""),
    gaveCards: kind === "purchase" ? [] : readCards(formData.get("gaveCards")),
    gotCards: kind === "sale" ? [] : readCards(formData.get("gotCards")),
    gaveCustom: kind === "purchase" ? [] : readCustom(formData.get("gaveCustom")),
    gotCustom: kind === "sale" ? [] : readCustom(formData.get("gotCustom")),
    gaveSealed: kind === "purchase" ? [] : readSealed(formData.get("gaveSealed")),
    gotSealed: kind === "sale" ? [] : readSealed(formData.get("gotSealed")),
    cashGave:
      kind === "sale" ? 0 : parseMoney(String(formData.get("cashGave") ?? "0")),
    cashGot:
      kind === "purchase" ? 0 : parseMoney(String(formData.get("cashGot") ?? "0")),
  };
}

function revalidateLedger(tradeId?: string) {
  revalidatePath("/");
  revalidatePath("/trades");
  revalidatePath("/stats");
  revalidatePath("/binder");
  revalidatePath("/trades/traded");
  revalidatePath("/trades/received");
  if (tradeId) {
    revalidatePath(`/trades/${tradeId}`);
    revalidatePath(`/trades/${tradeId}/edit`);
  }
}

export async function saveEntry(
  _state: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  const user = await requireUser();
  const input = readEntryInput(formData);
  const error = validateEntry(input);
  if (error) return { error };

  const tradeId = createEntry(user.id, input);
  revalidateLedger(tradeId);
  redirect(`/trades/${tradeId}`);
}

export async function saveEditedEntry(
  _state: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  const user = await requireUser();
  const tradeId = String(formData.get("tradeId") ?? "");
  const existing = tradeId ? getEntry(user.id, tradeId) : null;
  if (!existing) return { error: "Entry not found." };

  const input = { ...readEntryInput(formData), kind: existing.kind };
  const error = validateEntry(input);
  if (error) return { error };

  try {
    updateEntry(user.id, tradeId, input);
  } catch (caught) {
    return {
      error: caught instanceof Error ? caught.message : "Could not save changes.",
    };
  }

  revalidateLedger(tradeId);
  redirect(`/trades/${tradeId}`);
}

export async function removeEntry(formData: FormData) {
  const user = await requireUser();
  const tradeId = String(formData.get("tradeId") ?? "");
  if (!tradeId) redirect("/trades");

  deleteEntry(user.id, tradeId);
  revalidateLedger(tradeId);
  redirect("/trades");
}
