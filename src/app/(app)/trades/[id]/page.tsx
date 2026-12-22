export default async function TradeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <main className="page">
      <section className="sheet stack">
        <h1>Trade detail</h1>
        <p className="muted">Trade id: {id}</p>
        <p className="empty">No trade is loaded yet. This page will show one deal.</p>
      </section>
    </main>
  );
}
