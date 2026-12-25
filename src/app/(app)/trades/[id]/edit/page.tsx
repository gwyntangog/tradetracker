import Link from "next/link";
import { notFound } from "next/navigation";
import { EntryForm } from "@/components/EntryForm";
import { requireUser } from "@/lib/auth";
import { entryKindLabel, getEntry } from "@/lib/entries";

export default async function EditTradePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const entry = getEntry(user.id, id);
  if (!entry) notFound();

  return (
    <main className="page">
      <section className="sheet stack">
        <div className="row">
          <h1>Edit {entryKindLabel(entry.kind).toLowerCase()}</h1>
          <Link className="btn" href={`/trades/${entry.id}`}>
            Back to entry
          </Link>
        </div>
        <EntryForm entry={entry} />
      </section>
    </main>
  );
}
