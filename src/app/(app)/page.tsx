import Link from "next/link";
import { EntrySummary } from "@/components/EntrySummary";
import { requireUser } from "@/lib/auth";
import { listEntries, spendStats } from "@/lib/entries";
import { formatMoney } from "@/lib/money";

export default async function HomePage() {
  const user = await requireUser();
  const stats = spendStats(user.id);
  const recent = listEntries(user.id).slice(0, 5);

  return (
    <main className="page">
      <section className="sheet stack">
        <div>
          <h1>Home</h1>
          <p className="muted">
            Signed in as {user.email}
            {stats.entryCount > 0
              ? ` · ${stats.entryCount} ${stats.entryCount === 1 ? "entry" : "entries"}`
              : ""}
          </p>
        </div>
        <div className="stats">
          <div className="stat stat-out">
            Spent this month
            <strong>{formatMoney(stats.monthSpent)}</strong>
          </div>
          <div className="stat stat-out">
            Spent overall
            <strong>{formatMoney(stats.lifetimeSpent)}</strong>
          </div>
          <div className="stat stat-in">
            Earned
            <strong>{formatMoney(stats.lifetimeReturned)}</strong>
          </div>
          <div className={stats.lifetimeNet > 0 ? "stat stat-out" : "stat stat-in"}>
            Net hobby cost
            <strong>{formatMoney(stats.lifetimeNet)}</strong>
          </div>
        </div>
        {/* <p className="muted">
          Net hobby cost is cash spent minus cash that came back from sales and
          trades.
        </p> */}
        <div className="row">
          <Link className="btn solid" href="/trades/new">
            Log a trade
          </Link>
          <Link className="btn" href="/trades/new?kind=purchase">
            Log a purchase
          </Link>
          <Link className="btn" href="/stats">
            See monthly stats
          </Link>
        </div>
      </section>
      <section className="sheet stack">
        <h2>Recent entries</h2>
        {recent.length === 0 ? (
          <p className="empty">No trades or purchases logged yet.</p>
        ) : (
          recent.map((entry) => <EntrySummary key={entry.id} entry={entry} />)
        )}
      </section>
    </main>
  );
}
