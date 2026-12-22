import Link from "next/link";

const tabs = [
  { id: "for_trade", label: "For trade" },
  { id: "traded", label: "Traded" },
  { id: "received", label: "Received" },
] as const;

type BinderTab = (typeof tabs)[number]["id"];

function isBinderTab(value: string | undefined): value is BinderTab {
  return tabs.some((tab) => tab.id === value);
}

export default async function BinderPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const current: BinderTab = isBinderTab(tab) ? tab : "for_trade";
  const currentLabel = tabs.find((item) => item.id === current)?.label;

  return (
    <main className="page">
      <section className="sheet stack">
        <h1>Binder</h1>
        <div className="tabs">
          {tabs.map((item) => (
            <Link
              key={item.id}
              className={item.id === current ? "btn solid" : "btn"}
              href={`/binder?tab=${item.id}`}
            >
              {item.label}
            </Link>
          ))}
        </div>
        <p className="empty">No cards in {currentLabel} yet.</p>
      </section>
    </main>
  );
}
