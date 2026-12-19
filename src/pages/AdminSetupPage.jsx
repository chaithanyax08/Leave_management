import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { api } from "../api.js";
import { Button, ErrorBanner, Field } from "../components/Primitives.jsx";

export function AdminSetupPage() {
  const [values, setValues] = useState({ name: "", email: "", password: "", setupToken: "" });
  const [available, setAvailable] = useState(null);
  const [statusError, setStatusError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    api("/auth/admin/setup-status")
      .then(({ available: isAvailable }) => {
        if (active) setAvailable(isAvailable);
      })
      .catch((failure) => {
        if (active) setStatusError(failure.message);
      });
    return () => { active = false; };
  }, []);

  function update(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await signIn("/auth/admin/setup", values);
      navigate("/dashboard", { replace: true });
    } catch (failure) {
      setError(failure.message);
      if (failure.message.includes("already been completed")) setAvailable(false);
    } finally {
      setBusy(false);
    }
  }

  const setupClosed = available === false;

  return (
    <div className="flex min-h-screen flex-col bg-canvas px-4 py-8">
      <div className="mx-auto flex w-full max-w-[440px] items-center justify-between">
        <Link to="/admin/login" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-ink"><ArrowLeft size={16} /> Administrator sign in</Link>
        <Link to="/login" className="text-sm font-semibold text-brand-700 hover:text-brand-800">Employee sign in</Link>
      </div>
      <main className="mx-auto my-auto w-full max-w-[440px] py-10">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-brand-600 text-white"><ShieldCheck size={26} /></div>
          <p className="text-xs font-bold uppercase tracking-[.15em] text-brand-600">First-time setup</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Create administrator</h1>
          <p className="mt-2 text-sm text-muted">Create the first admin account for this workspace.</p>
        </div>

        <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-card sm:p-7">
          <ErrorBanner message={statusError || error} />
          {available === null && !statusError && <p role="status" className="py-6 text-center text-sm text-muted">Checking whether initial setup is available...</p>}
          {setupClosed && <div className="py-3 text-center"><p className="font-semibold text-ink">Setup is unavailable</p><p className="mt-2 text-sm leading-6 text-muted">An administrator has already been created, or setup has not been enabled. Sign in with an existing administrator account.</p><Link to="/admin/login" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-700">Go to administrator sign in <ArrowRight size={15} /></Link></div>}
          {available && <form onSubmit={submit} className="space-y-4">
            <Field label="Full name" name="name" autoComplete="name" placeholder="Your name" value={values.name} onChange={update} required minLength={2} maxLength={100} />
            <Field label="Administrator email" name="email" type="email" autoComplete="email" placeholder="you@company.com" value={values.email} onChange={update} required maxLength={254} />
            <Field label="Create password" name="password" type="password" autoComplete="new-password" placeholder="At least 12 characters" value={values.password} onChange={update} required minLength={12} maxLength={72} />
            <Field label="One-time setup token" name="setupToken" type="password" autoComplete="off" placeholder="Enter the token configured by the server" value={values.setupToken} onChange={update} required />
            <p className="text-xs leading-5 text-muted">The setup token is configured in the API environment.</p>
            <Button type="submit" disabled={busy} className="w-full py-3">{busy ? "Creating account..." : "Create administrator"} {!busy && <ArrowRight size={16} />}</Button>
          </form>}
        </section>
        <p className="mt-6 text-center text-xs text-slate-400">Initial setup closes automatically after the first administrator is created.</p>
      </main>
      <p className="text-center text-xs text-slate-400">© {new Date().getFullYear()} Daylight Leave Management</p>
    </div>
  );
}
