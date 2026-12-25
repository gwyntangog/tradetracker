import Link from "next/link";
import { EntrySummary } from "@/components/EntrySummary";
import { requireUser } from "@/lib/auth";
import { listEntries, type EntryKind } from "@/lib/entries";

const filters = [
  { id: "all", label: "All" },
  { id: "trade", label: "Trades" },
  { id: "purchase", label: "Purchases" },
  { id: "sale", label: "Sales" },
] as const;

function readFilter(value: string | undefined): "all" | EntryKind {
  return value === "trade" || value === "purchase" || value === "sale" ? value : "all";
}

export default async function TradesPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const user = await requireUser();
  const { kind } = await searchParams;
  const filter = readFilter(kind);
  const entries = listEntries(user.id, filter === "all" ? undefined : filter);

  return (
    <main className="page">
      <section className="sheet stack">
        <div className="row">
          <h1>History</h1>
          <Link className="btn solid" href="/trades/new">
            Log a trade
          </Link>
          <Link className="btn" href="/trades/new?kind=purchase">
            Log a purchase
          </Link>
          <Link className="btn" href="/trades/new?kind=sale">
            Log a sale
          </Link>
        </div>
        <div className="tabs">
          {filters.map((item) => (
            <Link
              key={item.id}
              className={filter === item.id ? "btn solid" : "btn"}
              href={item.id === "all" ? "/trades" : `/trades?kind=${item.id}`}
            >
              {item.label}
            </Link>
          ))}
        </div>
        <div className="row">
          <Link className="btn" href="/trades/traded">
            See all traded
          </Link>
          <Link className="btn" href="/trades/received">
            See all received
          </Link>
        </div>
        {entries.length === 0 ? (
          <p className="empty">No entries yet.</p>
        ) : (
          <div className="stack">
            {entries.map((entry) => (
              <EntrySummary key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
