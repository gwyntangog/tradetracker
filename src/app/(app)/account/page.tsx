import { logout } from "@/app/actions/auth";
import { DisplayNameForm } from "@/components/DisplayNameForm";
import { requireUser } from "@/lib/auth";

export default async function AccountPage() {
  const user = await requireUser();

  return (
    <main className="page">
      <section className="sheet stack">
        <h1>Account</h1>
        <p className="muted">Signed in as {user.email}</p>
        {user.displayName ? null : (
          <p className="muted">Choose a unique username so friends can find you.</p>
        )}
        <DisplayNameForm displayName={user.displayName} />
        {/* <p className="empty">Password change and data export will land here later.</p> */}
        <form action={logout}>
          <button className="btn" type="submit">
            Log out
          </button>
        </form>
      </section>
    </main>
  );
}
