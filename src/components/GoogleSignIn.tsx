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

  return (
    <div className="stack">
      {configured ? (
        <a className="btn google-btn" href="/api/auth/google">
          Continue with Google
        </a>
      ) : (
        <p className="muted">
          Google sign-in will appear here after the Google keys are added.
        </p>
      )}
      {message ? <p className="error">{message}</p> : null}
      <p className="divider">or use email</p>
    </div>
  );
}
