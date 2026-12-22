import { AuthForm } from "@/components/AuthForm";
import { GoogleSignIn } from "@/components/GoogleSignIn";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="auth-wrap">
      <section className="sheet auth-card stack">
        <div>
          <h1>Log in</h1>
          <p className="muted">Your trades and cash stay in this account.</p>
        </div>
        <GoogleSignIn error={error} />
        <AuthForm mode="login" />
      </section>
    </main>
  );
}
