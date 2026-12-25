import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { fetchCard } from "@/lib/cards";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const card = await fetchCard(id);
  return NextResponse.json(card);
}
