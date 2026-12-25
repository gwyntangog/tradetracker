"use client";

import { cardImageFallback, cardImageSrc } from "@/lib/tcgdex";

export function CardFace({
  name,
  image,
  product = false,
}: {
  name: string;
  image?: string | null;
  product?: boolean;
}) {
  const src = cardImageSrc(image ?? undefined);
  const fallback = cardImageFallback(image ?? undefined);
  const className = product ? "product-face" : undefined;

  if (!src) {
    return <div className={product ? "card-missing product-face" : "card-missing"}>{name}</div>;
  }

  return (
    <img
      className={className}
      src={src}
      alt={name}
      onError={(event) => {
        if (fallback && event.currentTarget.src !== fallback) {
          event.currentTarget.src = fallback;
          return;
        }
        event.currentTarget.style.display = "none";
      }}
    />
  );
}
