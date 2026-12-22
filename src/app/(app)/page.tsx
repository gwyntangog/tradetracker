import Link from "next/link";
import { requireUser } from "@/lib/auth";

export default async function HomePage() {
  const user = await requireUser();

  return (
    <main className="page">
      <section className="sheet stack">
        <div>
          <h1>Home</h1>
          <p className="muted">Signed in as {user.email}</p>
        </div>
        <div className="stats">
          <div className="stat">
            Cash in
            <strong>$0</strong>
          </div>
          <div className="stat">
            Cash out
            <strong>$0</strong>
          </div>
          <div className="stat">
            Trades
            <strong>0</strong>
          </div>
        </div>
        <div className="row">
          <Link className="btn solid" href="/trades/new">
            Log a trade
          </Link>
          <Link className="btn" href="/binder">
            Open binder
          </Link>
        </div>
      </section>
      <section className="sheet stack">
        <h2>Recent trades</h2>
        <p className="empty">No trades logged yet.</p>
      </section>
    </main>
  );
}
