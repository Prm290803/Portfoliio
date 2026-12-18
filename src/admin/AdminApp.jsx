// BuildCrew dashboard, served at /admin. Loaded on demand from App.jsx.
import { useEffect, useState } from "react";
import { NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Briefcase, Inbox, LayoutDashboard, LogOut, Menu, Users, Wrench, X, ExternalLink } from "lucide-react";
import { openedFromRecoveryLink, supabase, supabaseConfigured } from "../lib/supabase";
import { AdminProvider, useAdmin } from "./auth";
import Overview from "./Overview";
import { InquiryDetail, InquiryList } from "./Inquiries";
import { ContentEdit, ContentList } from "./ContentPages";
import { Button, ErrorBox, Field, Input, Spinner, cx } from "./ui";

const NAV = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/inquiries", label: "Inquiries", icon: Inbox },
  { to: "/admin/projects", label: "Projects", icon: Briefcase },
  { to: "/admin/services", label: "Services", icon: Wrench },
  { to: "/admin/team", label: "Team", icon: Users },
];

function Shell({ children }) {
  const { user } = useAdmin();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);

  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.map((item) => {
        const Icon = item.icon;
        const { to, label, end } = item;
        return (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            cx(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              isActive ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
            )
          }
        >
          <Icon className="w-4 h-4" /> {label}
        </NavLink>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="space-y-2 border-t border-neutral-200 pt-4 text-xs text-neutral-500">
      <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-neutral-900">
        <ExternalLink className="w-3.5 h-3.5" /> View website
      </a>
      <div className="truncate" title={user?.email}>{user?.email}</div>
      <button type="button" onClick={() => supabase.auth.signOut()} className="flex items-center gap-2 hover:text-neutral-900">
        <LogOut className="w-3.5 h-3.5" /> Sign out
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col justify-between border-r border-neutral-200 bg-white p-4 lg:flex">
        <div>
          <div className="mb-6 flex items-center gap-2 px-2">
            <img src="/Logo.png" alt="" className="h-7 w-7 object-contain" />
            <span className="font-semibold">BuildCrew</span>
            <span className="text-xs text-neutral-400">admin</span>
          </div>
          {nav}
        </div>
        {footer}
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 lg:hidden">
        <span className="font-semibold">BuildCrew admin</span>
        <button type="button" aria-label="Menu" onClick={() => setOpen(!open)} className="p-1">
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>
      {open && (
        <div className="space-y-4 border-b border-neutral-200 bg-white p-4 lg:hidden">
          {nav}
          {footer}
        </div>
      )}

      <main className="lg:pl-60">
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-10">{children}</div>
      </main>
    </div>
  );
}

function CenteredCard({ children }) {
  return (
    <div className="min-h-screen grid place-items-center bg-neutral-50 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-2">
          <img src="/Logo.png" alt="" className="h-8 w-8 object-contain" />
          <span className="text-lg font-semibold">BuildCrew admin</span>
        </div>
        {children}
      </div>
    </div>
  );
}

function Login() {
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) setError(error.message === "Invalid login credentials" ? "Wrong email or password." : error);
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/admin`,
      });
      if (error) setError(error);
      else setInfo("If that email has an account, a link to set a new password is on its way.");
    }
    setBusy(false);
  };

  return (
    <CenteredCard>
      <form onSubmit={submit} className="space-y-4">
        <ErrorBox error={error} />
        {info && <div className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">{info}</div>}
        <Field label="Email">
          <Input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        {mode === "signin" && (
          <Field label="Password">
            <Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
        )}
        <Button type="submit" loading={busy} className="w-full">
          {mode === "signin" ? "Sign in" : "Send reset link"}
        </Button>
        <button
          type="button"
          onClick={() => {
            setMode(mode === "signin" ? "reset" : "signin");
            setError(null);
            setInfo(null);
          }}
          className="w-full text-center text-xs text-neutral-500 hover:text-neutral-900"
        >
          {mode === "signin" ? "Forgot password?" : "Back to sign in"}
        </button>
      </form>
    </CenteredCard>
  );
}

function SetPassword({ onDone }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setError(error);
    else onDone();
  };
  return (
    <CenteredCard>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-neutral-600">Choose a new password for your admin account.</p>
        <ErrorBox error={error} />
        <Field label="New password" hint="At least 8 characters.">
          <Input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Button type="submit" loading={busy} className="w-full">Save password</Button>
      </form>
    </CenteredCard>
  );
}

function NotConfigured() {
  return (
    <CenteredCard>
      <p className="text-sm text-neutral-700">
        The dashboard isn't connected to Supabase yet. Add <code className="rounded bg-neutral-100 px-1">VITE_SUPABASE_URL</code> and{" "}
        <code className="rounded bg-neutral-100 px-1">VITE_SUPABASE_ANON_KEY</code> to the site's environment variables (Vercel → Settings → Environment
        Variables, and <code className="rounded bg-neutral-100 px-1">.env</code> locally), then redeploy.
      </p>
    </CenteredCard>
  );
}

function Gate() {
  const { session, isAdmin, checking, user } = useAdmin();
  const [recovering, setRecovering] = useState(openedFromRecoveryLink);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (checking) return <Spinner label="Checking your sign-in…" />;
  if (recovering && session) return <SetPassword onDone={() => setRecovering(false)} />;
  if (!session) return <Login />;
  if (!isAdmin) {
    return (
      <CenteredCard>
        <p className="mb-4 text-sm text-neutral-700">
          <strong>{user?.email}</strong> isn't on the admin list for this site. Ask the site owner to add it.
        </p>
        <Button variant="secondary" className="w-full" onClick={() => supabase.auth.signOut()}>Sign out</Button>
      </CenteredCard>
    );
  }

  return (
    <Shell>
      <Routes>
        <Route path="/admin" element={<Overview />} />
        <Route path="/admin/inquiries" element={<InquiryList />} />
        <Route path="/admin/inquiries/:id" element={<InquiryDetail />} />
        {["projects", "services", "team"].map((kind) => [
          <Route key={kind} path={`/admin/${kind}`} element={<ContentList kind={kind} />} />,
          <Route key={`${kind}-edit`} path={`/admin/${kind}/:id`} element={<ContentEdit key={kind} kind={kind} />} />,
        ])}
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </Shell>
  );
}

export default function AdminApp() {
  useEffect(() => {
    const prev = document.title;
    document.title = "BuildCrew admin";
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex, nofollow";
    document.head.appendChild(robots);
    return () => {
      document.title = prev;
      robots.remove();
    };
  }, []);

  return (
    <div className="bc-admin">
      {/* The public site sets a custom cursor on every element; use normal ones here. */}
      <style>{`.bc-admin, .bc-admin * { cursor: auto; } .bc-admin a, .bc-admin button, .bc-admin select, .bc-admin label:has(input[type=checkbox]) { cursor: pointer; } .bc-admin input, .bc-admin textarea { cursor: text; } .bc-admin button:disabled { cursor: not-allowed; }`}</style>
      {supabaseConfigured ? (
        <AdminProvider>
          <Gate />
        </AdminProvider>
      ) : (
        <NotConfigured />
      )}
    </div>
  );
}
