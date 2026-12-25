import { AuthForm } from "@/components/AuthForm";
import { GoogleSignIn } from "@/components/GoogleSignIn";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="auth-wrap">
      <section className="sheet auth-card stack">
        <div className="stack">
          <div className="auth-brand">
            <img className="auth-logo" src="/logo.png" alt="" width={32} height={32} />
            <span>Trade Tracker</span>
          </div>
          <div>
            <h1>Sign up</h1>
            <p className="muted">Create a private account for your trade book.</p>
          </div>
        </div>
        <GoogleSignIn error={error} />
        <AuthForm mode="signup" />
      </section>
    </main>
  );
}
