"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import {
  acceptFriendRequest,
  declineFriendRequest,
  removeFriend,
  sendFriendRequest,
  setDisplayName,
} from "@/lib/friends";

export type FriendFormState = {
  error?: string;
  message?: string;
};

function revalidateFriends(friendId?: string) {
  revalidatePath("/friends");
  revalidatePath("/account");
  if (friendId) revalidatePath(`/friends/${friendId}`);
}

export async function addFriend(
  _state: FriendFormState,
  formData: FormData,
): Promise<FriendFormState> {
  const user = await requireUser();
  const query = String(formData.get("friend") ?? "");
  const error = sendFriendRequest(user.id, query);
  if (error) return { error };

  revalidateFriends();
  return { message: "Friend request sent." };
}

export async function acceptFriend(formData: FormData) {
  const user = await requireUser();
  const requestId = String(formData.get("requestId") ?? "");
  if (!requestId) redirect("/friends");

  acceptFriendRequest(user.id, requestId);
  revalidateFriends();
  redirect("/friends");
}

export async function declineFriend(formData: FormData) {
  const user = await requireUser();
  const requestId = String(formData.get("requestId") ?? "");
  if (!requestId) redirect("/friends");

  declineFriendRequest(user.id, requestId);
  revalidateFriends();
  redirect("/friends");
}

export async function unfriend(formData: FormData) {
  const user = await requireUser();
  const friendId = String(formData.get("friendId") ?? "");
  if (!friendId) redirect("/friends");

  removeFriend(user.id, friendId);
  revalidateFriends(friendId);
  redirect("/friends");
}

export async function saveDisplayName(
  _state: FriendFormState,
  formData: FormData,
): Promise<FriendFormState> {
  const user = await requireUser();
  const error = setDisplayName(user.id, String(formData.get("displayName") ?? ""));
  if (error) return { error };

  revalidateFriends();
  return { message: "Username saved." };
}
