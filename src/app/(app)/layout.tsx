import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/auth";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireUser();

  return (
    <>
      <Nav />
      {children}
      <p className="footer-note">Private ledger. Cash stays off the binder.</p>
    </>
  );
}
