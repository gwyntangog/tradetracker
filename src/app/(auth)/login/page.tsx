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
        <img
          className="auth-gif"
          src="/login.webp"
          alt=""
          width={112}
          height={112}
        />
        <div className="stack">
          <div className="auth-brand">
            <img className="auth-logo" src="/logo.png" alt="" width={32} height={32} />
            <span>Trade Tracker</span>
          </div>
          <div>
            <h1>Log in</h1>
            <p className="muted">Track your trades with us!</p>
          </div>
        </div>
        <GoogleSignIn error={error} />
        <AuthForm mode="login" />
      </section>
    </main>
  );
}
