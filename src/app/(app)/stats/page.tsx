import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { spendStats } from "@/lib/entries";
import { formatMoney, formatMonth } from "@/lib/money";

export default async function StatsPage() {
  const user = await requireUser();
  const stats = spendStats(user.id);

  return (
    <main className="page">
      <section className="sheet stack">
        <div>
          <h1>Stats</h1>
          <p className="muted">
            Cash spent is every dollar that left your pocket. Net hobby cost
            subtracts cash you earned.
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
      </section>
      <section className="sheet stack">
        <h2>By month</h2>
        {stats.months.length === 0 ? (
          <p className="empty">No cash logged yet.</p>
        ) : (
          <div className="month-list">
            <div className="month-row month-head">
              <span>Month</span>
              <span>Spent</span>
              <span>Earned</span>
              <span>Net</span>
            </div>
            {stats.months.map((row) => (
              <div className="month-row" key={row.month}>
                <span>{formatMonth(row.month)}</span>
                <span className="money-out" data-label="Spent">
                  {formatMoney(row.spent)}
                </span>
                <span className="money-in" data-label="Earned">
                  {formatMoney(row.returned)}
                </span>
                <span
                  className={row.net > 0 ? "money-out" : "money-in"}
                  data-label="Net"
                >
                  {formatMoney(row.net)}
                </span>
              </div>
            ))}
          </div>
        )}
        <div className="row">
          <Link className="btn" href="/trades">
            Open history
          </Link>
        </div>
      </section>
    </main>
  );
}
