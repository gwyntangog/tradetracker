import { EntryForm } from "@/components/EntryForm";
import type { EntryKind } from "@/lib/entries";

function readKind(value: string | undefined): EntryKind {
  return value === "purchase" || value === "sale" ? value : "trade";
}

export default async function NewTradePage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const { kind } = await searchParams;

  return (
    <main className="page">
      <section className="sheet stack">
        <h1>New entry</h1>
        <EntryForm initialKind={readKind(kind)} />
      </section>
    </main>
  );
}
