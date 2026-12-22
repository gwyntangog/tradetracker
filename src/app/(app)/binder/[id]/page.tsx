export default async function BinderCardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <main className="page">
      <section className="sheet stack">
        <h1>Card detail</h1>
        <p className="muted">Card id: {id}</p>
        <p className="empty">
          Set, condition, notes, and trade history will show here. Cash stays on
          the trade, not on the card.
        </p>
      </section>
    </main>
  );
}
