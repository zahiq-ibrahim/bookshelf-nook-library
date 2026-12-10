import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AuthShell } from "@/components/AuthShell";
import { Brand } from "@/components/Brand";
import { Field, Spinner } from "@/components/ui-basic";
import { AdminApi, parseApiError, type AdminStats } from "@/lib/api";

type AdminSession = { token: string; expiresAt: number };
const SESSION_KEY = "bookLibrary.adminSession";

function readAdminSession(): AdminSession | null {
  if (typeof window === "undefined") return null;
  try {
    const session = JSON.parse(window.sessionStorage.getItem(SESSION_KEY) ?? "null");
    return typeof session?.token === "string" && Number.isFinite(session.expiresAt)
      && session.expiresAt > Date.now() ? session : null;
  } catch {
    return null;
  }
}

export const Route = createFileRoute("/admin")({
  ssr: false,
  beforeLoad: () => ({ adminSession: readAdminSession() }),
  head: () => ({ meta: [{ title: "Admin · Bookshelf" }, { name: "robots", content: "noindex" }] }),
  component: AdminPage,
});

function AdminPage() {
  const { adminSession } = Route.useRouteContext();
  const [session, setSession] = useState(adminSession);
  const [notice, setNotice] = useState("");

  const signOut = useCallback((reason = "") => {
    window.sessionStorage.removeItem(SESSION_KEY);
    setSession(null);
    setNotice(reason);
  }, []);

  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(() => {
      signOut("Your admin session expired. Sign in again.");
    }, Math.max(0, session.expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [session, signOut]);

  function signIn(token: string, expiresIn: number) {
    const next = { token, expiresAt: Date.now() + expiresIn * 1000 };
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
    setNotice("");
    setSession(next);
  }

  return session
    ? <AdminDashboard token={session.token} signOut={signOut} />
    : <AdminLogin notice={notice} onSignedIn={signIn} />;
}

function AdminLogin({
  notice, onSignedIn,
}: {
  notice: string;
  onSignedIn: (token: string, expiresIn: number) => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { token, expiresIn } = await AdminApi.login({ email, password });
      onSignedIn(token, expiresIn);
    } catch (err) {
      const failure = parseApiError(err, "Admin sign-in failed.");
      setError(failure.status === 503 ? "Admin sign-in is unavailable on this server." : failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Admin sign-in" footer={<Link to="/login">Back to Bookshelf sign-in</Link>}>
      {notice && <p className="admin-notice" role="status">{notice}</p>}
      <form onSubmit={submit}>
        <Field id="admin-email" label="Email">
          <input id="admin-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field id="admin-password" label="Password">
          <input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error && <p className="error-text" role="alert">{error}</p>}
        <button className="btn btn--primary btn--block" disabled={busy}>{busy ? <Spinner label="Signing in" /> : "Sign in"}</button>
      </form>
    </AuthShell>
  );
}

function AdminDashboard({ token, signOut }: { token: string; signOut: (reason?: string) => void }) {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    AdminApi.stats(token, page, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setStats(result);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        const failure = parseApiError(err, "Could not load library statistics.");
        if (failure.status === 401) {
          signOut("Your admin session ended. Sign in again.");
        } else {
          setError(failure.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token, page, retry, signOut]);

  return (
    <div className="page">
      <header className="topbar">
        <Link to="/" className="brand-link"><Brand /></Link>
        <button className="btn btn--sm" onClick={() => signOut()}>Sign out</button>
      </header>
      <main className="page__main admin-dashboard">
        <header className="library-head"><h1>Admin dashboard</h1></header>
        {error && (
          <div className="state state--error" role="alert">
            {error} <button className="btn btn--sm" onClick={() => setRetry((previous) => previous + 1)}>Try again</button>
          </div>
        )}
        {loading && !stats && <p className="state"><Spinner /> Loading statistics</p>}
        {stats && (
          <>
            <dl className="admin-metrics">
              <div><dt>Libraries</dt><dd>{stats.summary.totalLibraries.toLocaleString()}</dd></div>
              <div><dt>Total books</dt><dd>{stats.summary.totalBooks.toLocaleString()}</dd></div>
              <div><dt>Books read</dt><dd>{stats.summary.booksRead.toLocaleString()}</dd></div>
              <div><dt>Unread books</dt><dd>{stats.summary.unreadBooks.toLocaleString()}</dd></div>
            </dl>
            <section className="admin-libraries" aria-labelledby="admin-libraries-title" aria-busy={loading}>
              <h2 id="admin-libraries-title">Libraries</h2>
              {stats.libraries.length ? (
                <div className="admin-table-wrap">
                  <table className="admin-table" aria-labelledby="admin-libraries-title">
                    <thead><tr><th scope="col">Library name</th><th scope="col">Books</th><th scope="col">Read</th><th scope="col">Unread</th></tr></thead>
                    <tbody>
                      {stats.libraries.map((library) => (
                        <tr key={library.id}>
                          <th scope="row">{library.name}</th>
                          <td>{library.totalBooks.toLocaleString()}</td>
                          <td>{library.booksRead.toLocaleString()}</td>
                          <td>{(library.totalBooks - library.booksRead).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p className="state">{stats.summary.totalLibraries ? "No libraries on this page." : "No libraries yet."}</p>}
              {(stats.totalPages > 1 || stats.page > 1) && (
                <nav className="admin-pagination" aria-label="Library pages">
                  <button className="btn btn--sm" disabled={loading || stats.page <= 1} onClick={() => setPage(stats.page - 1)}>Previous</button>
                  <span className="small muted" aria-live="polite">Page {stats.page} of {stats.totalPages}</span>
                  <button className="btn btn--sm" disabled={loading || stats.page >= stats.totalPages} onClick={() => setPage(stats.page + 1)}>Next</button>
                </nav>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
