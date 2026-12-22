import Link from "next/link";

export default function TradesPage() {
  return (
    <main className="page">
      <section className="sheet stack">
        <div className="row">
          <h1>Trade history</h1>
          <Link className="btn solid" href="/trades/new">
            Log a trade
          </Link>
        </div>
        <p className="empty">No trades logged yet. History will show cards and cash here.</p>
      </section>
    </main>
  );
}
