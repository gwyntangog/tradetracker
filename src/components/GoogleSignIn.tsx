import { isGoogleConfigured } from "@/lib/google";

const messages: Record<string, string> = {
  google_unconfigured:
    "Google sign-in is not set up yet. Add the Google keys, then try again.",
  google_denied: "Google sign-in was cancelled.",
  google_failed: "Google sign-in failed. Try again.",
};

export function GoogleSignIn({ error }: { error?: string }) {
  const configured = isGoogleConfigured();
  const message = error ? messages[error] : undefined;

  if (!configured && !message) return null;

  return (
    <div className="stack">
      {configured ? (
        <a className="btn google-btn" href="/api/auth/google">
          Continue with Google
        </a>
      ) : null}
      {message ? <p className="error">{message}</p> : null}
      {configured ? <p className="divider">or use email</p> : null}
    </div>
  );
}
