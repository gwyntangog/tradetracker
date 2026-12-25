import Link from "next/link";
import { CardFace } from "@/components/CardFace";
import { entryKindLabel, type LedgerEntry } from "@/lib/entries";
import { formatMoney } from "@/lib/money";

function itemText(
  items: LedgerEntry["items"],
  kind: "card" | "custom" | "sealed",
) {
  return items
    .filter((item) => item.kind === kind)
    .map((item) => {
      const name =
        kind === "custom"
          ? (item.cardName ?? "Custom item")
          : (item.cardName ?? item.cardId);
      return `${name}${item.quantity > 1 ? ` ×${item.quantity}` : ""}`;
    })
    .join(", ");
}

export function EntrySummary({ entry }: { entry: LedgerEntry }) {
  const preview = entry.items.find((item) => item.kind === "card");
  const sealedPreview = entry.items.find((item) => item.kind === "sealed");
  const customPreview = entry.items.find((item) => item.kind === "custom");
  const cash = entry.items.filter((item) => item.kind === "cash");
  const cardText = itemText(entry.items, "card");
  const sealedText = itemText(entry.items, "sealed");
  const customText = itemText(entry.items, "custom");
  const goodsText = [cardText, sealedText, customText].filter(Boolean).join(" · ");

  return (
    <Link className="entry-row" href={`/trades/${entry.id}`}>
      <div className="entry-thumb">
        {preview ? (
          <CardFace name={preview.cardName ?? "Card"} image={preview.cardImage} />
        ) : sealedPreview ? (
          <CardFace
            name={sealedPreview.cardName ?? "Sealed product"}
            image={sealedPreview.cardImage}
            product
          />
        ) : customPreview ? (
          <div className="custom-thumb">{customPreview.cardName ?? "Item"}</div>
        ) : (
          <div className="cash-thumb">$</div>
        )}
      </div>
      <div>
        <p className="entry-title">
          {entryKindLabel(entry.kind)}
          {entry.counterparty ? ` · ${entry.counterparty}` : ""}
        </p>
        <p className="muted">
          {entry.tradedOn}
          {entry.place ? ` · ${entry.place}` : ""}
        </p>
        <p>
          {goodsText}
          {goodsText && cash.length > 0 ? " · " : null}
          {cash.map((item, index) => (
            <span
              key={item.id}
              className={item.direction === "gave" ? "money-out" : "money-in"}
            >
              {index > 0 ? " " : null}
              {item.direction === "gave" ? "-" : "+"}
              {formatMoney(item.cashAmount ?? 0)}
            </span>
          ))}
        </p>
      </div>
    </Link>
  );
}
