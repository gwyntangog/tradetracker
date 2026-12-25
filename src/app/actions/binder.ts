"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import {
  addCardToForTrade,
  moveReceivedCardToForTrade,
  removeForTradeCard,
  setBinderCardFinish,
  setBinderCardHidden,
} from "@/lib/entries";

function revalidateBinder(binderId?: string) {
  revalidatePath("/binder");
  revalidatePath("/trades/traded");
  revalidatePath("/trades/received");
  if (binderId) revalidatePath(`/binder/${binderId}`);
}

export async function addBinderCard(formData: FormData) {
  const user = await requireUser();
  addCardToForTrade(user.id, {
    cardId: String(formData.get("cardId") ?? ""),
    name: String(formData.get("name") ?? ""),
    image: String(formData.get("image") ?? "") || undefined,
    localId: String(formData.get("localId") ?? "") || undefined,
    finish: String(formData.get("finish") ?? "") || undefined,
  });
  revalidateBinder();
}

export async function saveBinderCardFinish(formData: FormData) {
  const user = await requireUser();
  const binderId = String(formData.get("binderId") ?? "");
  const finish = String(formData.get("finish") ?? "");
  if (!binderId) redirect("/binder");

  const nextId = setBinderCardFinish(user.id, binderId, finish);
  revalidateBinder(binderId);
  revalidateBinder(nextId);
  redirect(`/binder/${nextId}`);
}

export async function saveBinderCardHidden(formData: FormData) {
  const user = await requireUser();
  const binderId = String(formData.get("binderId") ?? "");
  if (!binderId) redirect("/binder");

  setBinderCardHidden(user.id, binderId, formData.get("hidden") === "1");
  revalidateBinder(binderId);
  redirect(`/binder/${binderId}`);
}

export async function removeBinderCard(formData: FormData) {
  const user = await requireUser();
  const binderId = String(formData.get("binderId") ?? "");
  if (!binderId) redirect("/binder");

  removeForTradeCard(user.id, binderId);
  revalidateBinder(binderId);
  redirect("/binder");
}

export async function moveBinderCardToForTrade(formData: FormData) {
  const user = await requireUser();
  const binderId = String(formData.get("binderId") ?? "");
  if (!binderId) redirect("/trades/received");

  const nextId = moveReceivedCardToForTrade(user.id, binderId);
  revalidateBinder(binderId);
  revalidateBinder(nextId);
  redirect("/binder");
}
