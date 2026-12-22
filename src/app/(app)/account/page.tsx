import { logout } from "@/app/actions/auth";
import { requireUser } from "@/lib/auth";

export default async function AccountPage() {
  const user = await requireUser();

  return (
    <main className="page">
      <section className="sheet stack">
        <h1>Account</h1>
        <p className="muted">Signed in as {user.email}</p>
        <p className="empty">Password change and data export will land here later.</p>
        <form action={logout}>
          <button className="btn" type="submit">
            Log out
          </button>
        </form>
      </section>
    </main>
  );
}
