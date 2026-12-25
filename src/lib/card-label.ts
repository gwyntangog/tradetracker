import { finishLabel } from "./card-finish";

export function cardNumberLabel(
  setCode?: string | null,
  localId?: string | null,
) {
  if (setCode && localId) return `${setCode} ${localId}`;
  return setCode || localId || "";
}

export function cardMetaLabel(
  setCode?: string | null,
  localId?: string | null,
  finish?: string | null,
) {
  return [cardNumberLabel(setCode, localId), finishLabel(finish)]
    .filter(Boolean)
    .join(" · ");
}
