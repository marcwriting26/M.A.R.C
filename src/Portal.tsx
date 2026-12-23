import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase, incoming } from "./supabase";
import { Demo } from "./Demo";
import { StudentPortal } from "./Student";
import { OwnerPortal } from "./Owner";
import type { Profile } from "./types";
import { LogIn, Mail, ArrowLeft, ShieldCheck, LockKeyhole } from "lucide-react";
import { Brand, Support } from "./ui";

const previewUrl = "https://marc-learning-portal.marcwriting26.workers.dev";
type LinkMode = "invite" | "recovery";
const actionStorageKey = "marc-pending-auth-action";
type PendingAction = { mode: LinkMode; userId: string; sessionId: string };
function sessionIdentity(session: Session) {
  // UI continuity only; the server validates JWTs and live sessions independently.
  try {
    const part = session.access_token.split(".")[1];
    return String(
      JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/"))).session_id ||
        "",
    );
  } catch {
    return "";
  }
}
function rememberAction(session: Session, mode: LinkMode) {
  try {
    const sessionId = sessionIdentity(session);
    if (sessionId)
      sessionStorage.setItem(
        actionStorageKey,
        JSON.stringify({ mode, userId: session.user.id, sessionId }),
      );
  } catch {
    /* optional browser storage */
  }
}
function restoreAction(session: Session): LinkMode | null {
  try {
    const action = JSON.parse(
      sessionStorage.getItem(actionStorageKey) || "null",
    ) as PendingAction | null;
    if (
      action &&
      action.userId === session.user.id &&
      action.sessionId &&
      action.sessionId === sessionIdentity(session) &&
      (action.mode === "invite" || action.mode === "recovery")
    )
      return action.mode;
  } catch {
    /* optional browser storage */
  }
  return null;
}
function clearAction() {
  try {
    sessionStorage.removeItem(actionStorageKey);
  } catch {
    /* optional browser storage */
  }
}

type Account = {
  user: User;
  profile: Profile | null;
  owner: boolean;
  needsMfa: boolean;
};
function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="welcome">
      <section className="intro">
        <Brand />
        <p className="eyebrow">WRITING ACADEMY</p>
        <div className="intro-story">
          <h1>
            Find your voice.
            <br />
            Shape your story.
          </h1>
          <p>A thoughtful space to learn, practise and grow as a writer.</p>
          <p className="eyebrow">WITH DR. AGBOOLA A. ONI</p>
        </div>
      </section>
      <section className="auth-content">
        <div className="mobile-brand">
          <Brand />
        </div>
        <p className="eyebrow auth-wordmark">MARC LEARNING PORTAL</p>
        <div className="login">{children}</div>
      </section>
    </main>
  );
}
function Login({
  preview,
  linkError,
  signedIn,
}: {
  preview: () => void;
  linkError: boolean;
  signedIn: () => void;
}) {
  const [reset, setReset] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(
    linkError
      ? "This invitation or recovery link is invalid or expired. Contact the course owner or request a new link."
      : "",
  );
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (reset) {
        // Exact approved development origin; no caller-controlled redirect.
        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          { redirectTo: previewUrl },
        );
        if (error && error.status !== 400)
          setError(
            "Recovery is temporarily unavailable. Please try again later.",
          );
        else
          setMessage(
            "If this address has an eligible account, a recovery link will be sent.",
          );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error)
          setError(
            "Sign-in failed. Check your credentials or contact the course owner.",
          );
        else signedIn();
      }
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setPassword("");
      setBusy(false);
    }
  };
  return (
    <AuthShell>
      <span className="eyebrow">
        {reset ? "LET’S GET YOU BACK IN" : "WELCOME BACK"}
      </span>
      <h2>{reset ? "Reset your password" : "Your next chapter awaits."}</h2>
      <p>
        {reset
          ? "Enter the email used for your invitation. We’ll help you return to your learning."
          : "Sign in to continue your courses and find your learning resources."}
      </p>
      <form onSubmit={submit}>
        <label>
          Email address
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="you@example.com"
          />
        </label>
        {!reset && (
          <label>
            Password
            <input
              required
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        )}
        {error && (
          <p className="notice" role="alert">
            {error}
          </p>
        )}
        {message && (
          <p className="success" role="status">
            {message}
          </p>
        )}
        <button disabled={busy}>
          {reset ? (
            <Mail size={18} aria-hidden="true" />
          ) : (
            <LogIn size={18} aria-hidden="true" />
          )}
          <span>
            {busy ? "Please wait…" : reset ? "Send recovery link" : "Sign in"}
          </span>
        </button>
      </form>
      <button
        className="text-button"
        onClick={() => {
          setReset(!reset);
          setError("");
          setMessage("");
        }}
      >
        {reset && <ArrowLeft size={18} aria-hidden="true" />}
        {reset ? "Return to sign-in" : "Forgot password?"}
      </button>
      {!reset && (
        <p className="invitation-note">
          New here? Use the invitation sent to your email.
        </p>
      )}
      <Support />
      <details className="preview-disclosure">
        <summary>Take a look around</summary>
        <p>Explore a fictional example with sample courses and students.</p>
        <button className="secondary" onClick={preview}>
          Explore the fictional preview
        </button>
      </details>
    </AuthShell>
  );
}
function PasswordSetup({
  mode,
  done,
  signOut,
}: {
  mode: LinkMode;
  done: () => void;
  signOut: () => void;
}) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (password.length < 12 || password !== confirmation) {
      setError("Use at least 12 characters and enter the same password twice.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error)
        setError(
          "Password could not be saved. Your link may have expired or your account may require another verification step.",
        );
      else {
        setPassword("");
        setConfirmation("");
        done();
      }
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <AuthShell>
      <span className="auth-symbol">
        <LockKeyhole size={26} aria-hidden="true" />
      </span>
      <h2>
        {mode === "invite" ? "Accept your invitation" : "Set a new password"}
      </h2>
      <p>Choose a strong password with at least 12 characters.</p>
      <form onSubmit={save}>
        <label>
          New password
          <input
            type="password"
            required
            minLength={12}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <label>
          Confirm password
          <input
            type="password"
            required
            minLength={12}
            autoComplete="new-password"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
          />
        </label>
        {error && (
          <p className="notice" role="alert">
            {error}
          </p>
        )}
        <button disabled={busy}>{busy ? "Saving…" : "Save password"}</button>
      </form>
      <button className="secondary" onClick={signOut}>
        Cancel and sign out
      </button>
    </AuthShell>
  );
}
function MfaGate({
  signOut,
  verified,
  owner,
}: {
  signOut: () => void;
  verified: () => void;
  owner: boolean;
}) {
  const [factors, setFactors] = useState<
    { id: string; friendly_name?: string | null }[] | null
  >(null);
  const [factorId, setFactorId] = useState("");
  const [setup, setSetup] = useState<{ qr: string; secret: string } | null>(
    null,
  );
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = async () => {
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error || !data) {
      setError("Unable to check your authenticator. Sign in again.");
      return;
    }
    const verified = data.totp.filter((f) => f.status === "verified");
    setFactors(verified);
    setFactorId(verified[0]?.id || "");
  };
  useEffect(() => {
    void load();
  }, []);
  const enroll = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "MARC Authenticator " + Date.now(),
      });
      if (error || !data) {
        setError(
          "Authenticator setup failed. Contact the administrator if an unfinished setup already exists.",
        );
        return;
      }
      const qr = data.totp.qr_code;
      if (
        !qr.startsWith("data:image/svg+xml") &&
        !qr.startsWith("data:image/png")
      ) {
        setError(
          "Authenticator image could not be loaded. Contact the administrator.",
        );
        return;
      }
      setSetup({ qr, secret: data.totp.secret });
      setFactorId(data.id);
    } catch {
      setError("Authenticator setup failed.");
    } finally {
      setBusy(false);
    }
  };
  const verify = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !factorId) return;
    setBusy(true);
    setError("");
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code,
      });
      if (error) {
        setError("Verification failed. Enter the current six-digit code.");
        return;
      }
      setCode("");
      setSetup(null);
      verified();
    } catch {
      setError("Unable to verify this code. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <AuthShell>
      <span className="auth-symbol">
        <ShieldCheck size={26} aria-hidden="true" />
      </span>
      <span className="eyebrow">TWO-STEP VERIFICATION</span>
      <h2>{owner ? "Secure owner access" : "Verify your account"}</h2>
      <p>Use your authenticator app to continue.</p>
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
      {factors === null && !error && (
        <p role="status">Checking your security settings…</p>
      )}
      {factors?.length === 0 && !setup && (
        <button disabled={busy} onClick={() => void enroll()}>
          Set up authenticator app
        </button>
      )}
      {setup && (
        <>
          <img
            className="qr"
            src={setup.qr}
            alt="Authenticator enrollment QR code"
          />
          <p>Scan the code or enter the setup key manually.</p>
          <code className="setup-key">{setup.secret}</code>
        </>
      )}
      {(setup || Boolean(factors?.length)) && (
        <form onSubmit={verify}>
          {!setup && factors && factors.length > 1 && (
            <label>
              Authenticator
              <select
                value={factorId}
                onChange={(e) => setFactorId(e.target.value)}
              >
                {factors.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.friendly_name || "Authenticator"}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Six-digit code
            <input
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              required
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
          </label>
          <button disabled={busy || code.length !== 6}>Verify</button>
        </form>
      )}
      <button className="secondary" onClick={signOut}>
        Sign out
      </button>
    </AuthShell>
  );
}

export function Portal() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<LinkMode | null>(null);
  const actionUser = useRef<string | null>(null);
  const [linkError, setLinkError] = useState(incoming.error);
  const [account, setAccount] = useState<{
    token: string;
    value: Account;
  } | null>(null);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(false);
  const [generation, setGeneration] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  useEffect(() => {
    // The SDK initializes the URL session before INITIAL_SESSION. Consume an
    // invitation/recovery only once and only when the returned token matches it.
    // Never await a Supabase request inside its auth event callback.
    const intent = { ...incoming };
    incoming.token = null;
    let initialized = false;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, current) => {
      if (
        intent.token &&
        current?.access_token === intent.token &&
        (intent.type === "invite" || intent.type === "recovery") &&
        !intent.error
      ) {
        actionUser.current = current.user.id;
        setMode(intent.type);
        rememberAction(current, intent.type);
        setLinkError(false);
        intent.token = null;
      }
      if (event === "INITIAL_SESSION" && !initialized) {
        initialized = true;
        if (intent.token || intent.error) {
          clearAction();
          setLinkError(true);
          intent.token = null;
        } else if (!actionUser.current && current) {
          const pending = restoreAction(current);
          if (pending) {
            actionUser.current = current.user.id;
            setMode(pending);
          } else clearAction();
        }
        // Remove rejected action parameters without touching a valid login token
        // before the SDK has finished consuming it.
        if (intent.error || window.location.hash.includes("access_token=")) {
          history.replaceState(null, "", window.location.pathname);
        }
      }
      if (
        actionUser.current &&
        current &&
        current.user.id !== actionUser.current
      ) {
        actionUser.current = null;
        clearAction();
        setMode(null);
        setLinkError(true);
      }
      if (event === "SIGNED_OUT") {
        actionUser.current = null;
        clearAction();
        setMode(null);
        setAccount(null);
        setLinkError(false);
      }
      if (current) setPreview(false);
      setSession(current);
      setReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);
  const token = session?.access_token;
  useEffect(() => {
    if (!token || mode || linkError) return;
    let cancelled = false;
    const fetchAccount = async () => {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser(token);
        if (authError || !user || user.is_anonymous || !user.email_confirmed_at)
          throw Error();
        const [p, o, m] = await Promise.all([
          supabase
            .from("profiles")
            .select("id,display_name,active")
            .eq("id", user.id)
            .maybeSingle(),
          supabase
            .from("owners")
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle(),
          supabase.auth.mfa.getAuthenticatorAssuranceLevel(token),
        ]);
        if (p.error || o.error || m.error || !m.data) throw Error();
        const owner = Boolean(o.data),
          needsMfa =
            m.data.currentLevel !== "aal2" &&
            (owner || m.data.nextLevel === "aal2");
        if (!cancelled) {
          setAccount({
            token,
            value: { user, profile: p.data as Profile | null, owner, needsMfa },
          });
          setError("");
        }
      } catch {
        if (!cancelled) {
          setAccount(null);
          setError("Account verification failed. Refresh or sign in again.");
        }
      }
    };
    setError("");
    void fetchAccount();
    return () => {
      cancelled = true;
    };
  }, [token, mode, linkError, generation]);
  const signOut = async () => {
    setSigningOut(true);
    setError("");
    setAccount(null);
    setPreview(false);
    try {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) {
        setError(
          "Sign-out could not be confirmed. Retry before leaving a shared device.",
        );
        return;
      }
      setSession(null);
      setMode(null);
      setLinkError(false);
      actionUser.current = null;
      clearAction();
      setError("");
      setSigningOut(false);
    } catch {
      setError(
        "Sign-out could not be confirmed. Retry before leaving a shared device.",
      );
    }
  };
  if (!ready)
    return (
      <AuthShell>
        <p role="status">Loading secure portal…</p>
      </AuthShell>
    );
  if (signingOut)
    return (
      <AuthShell>
        <p role="status">{error || "Signing out…"}</p>
        {error && (
          <button onClick={() => void signOut()}>Retry sign-out</button>
        )}
      </AuthShell>
    );
  if (preview && !session) return <Demo exit={() => setPreview(false)} />;
  if (!session)
    return (
      <Login
        linkError={linkError}
        preview={() => setPreview(true)}
        signedIn={() => setLinkError(false)}
      />
    );
  if (mode)
    return (
      <PasswordSetup
        key={session.user.id}
        mode={mode}
        done={() => {
          actionUser.current = null;
          clearAction();
          setMode(null);
          setAccount(null);
          setGeneration((x) => x + 1);
        }}
        signOut={() => void signOut()}
      />
    );
  if (linkError)
    return (
      <AuthShell>
        <h2>Invalid action link</h2>
        <p>
          Sign out and request a new invitation or recovery link. Your existing
          account will not be changed.
        </p>
        <button onClick={() => void signOut()}>Sign out</button>
      </AuthShell>
    );
  if (!account || account.token !== token)
    return (
      <AuthShell>
        <p role={error ? "alert" : "status"}>
          {error || "Verifying your account…"}
        </p>
        {error && (
          <button onClick={() => setGeneration((x) => x + 1)}>
            Retry verification
          </button>
        )}
        <button className="secondary" onClick={() => void signOut()}>
          Sign out
        </button>
      </AuthShell>
    );
  const { value } = account;
  if (!value.profile?.active)
    return (
      <AuthShell>
        <span className="auth-symbol">
          <LockKeyhole size={26} aria-hidden="true" />
        </span>
        <h2>Awaiting course access</h2>
        <p>
          Your email has been verified. The owner must approve your account
          before you can view any courses.
        </p>
        <button
          onClick={() => {
            setAccount(null);
            setGeneration((x) => x + 1);
          }}
        >
          Check approval
        </button>
        <button className="secondary" onClick={() => void signOut()}>
          Sign out
        </button>
      </AuthShell>
    );
  if (value.needsMfa)
    return (
      <MfaGate
        key={value.user.id}
        owner={value.owner}
        signOut={() => void signOut()}
        verified={() => {
          setAccount(null);
          setGeneration((x) => x + 1);
        }}
      />
    );
  return value.owner ? (
    <OwnerPortal key={value.user.id} signOut={() => void signOut()} />
  ) : (
    <StudentPortal
      key={value.user.id}
      profile={value.profile}
      signOut={() => void signOut()}
    />
  );
}
