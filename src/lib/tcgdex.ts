export type ResolvedCard = {
  id: string;
  name: string;
  set?: string;
  localId?: string;
  image?: string;
};

export function cardImageSrc(image?: string) {
  return image ? `${image}/high.webp` : undefined;
}

export function cardImageFallback(image?: string) {
  return image ? `${image}/high.png` : undefined;
}

export async function fetchCard(id: string): Promise<ResolvedCard> {
  try {
    const response = await fetch(
      `https://api.tcgdex.net/v2/en/cards/${encodeURIComponent(id)}`,
    );
    if (!response.ok) {
      return { id, name: id };
    }

    const card = (await response.json()) as {
      name?: string;
      localId?: string;
      image?: string;
      set?: { name?: string };
    };

    return {
      id,
      name: card.name ?? id,
      set: card.set?.name,
      localId: card.localId,
      image: card.image,
    };
  } catch {
    return { id, name: id };
  }
}
