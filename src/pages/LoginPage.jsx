import { useState } from "react";
import { ArrowRight, ArrowUpRight, Check, ShieldCheck } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { Button, ErrorBanner, Field } from "../components/Primitives.jsx";

const copy = {
  employee: { title: "Welcome back", subtitle: "Sign in to manage your time away.", endpoint: "/auth/login" },
  admin: { title: "Administrator sign in", subtitle: "Manage requests and support your team.", endpoint: "/auth/admin/login" },
  register: { title: "Make time for life", subtitle: "Create your employee account to get started." },
};

export function LoginPage({ mode }) {
  const [values, setValues] = useState({ name: "", email: "", password: "", department: "", title: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const register = mode === "register";
  const text = copy[mode];

  function update(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (register) {
        await signIn("/auth/register", values);
      } else {
        await signIn(text.endpoint, { email: values.email, password: values.password });
      }
      navigate(location.state?.from || "/dashboard", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[1.05fr_.95fr]">
      <section className="relative hidden min-h-screen overflow-hidden bg-[#172a50] p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div className="absolute -right-36 -top-20 h-[480px] w-[480px] rounded-full border border-white/10" />
        <div className="absolute -right-12 top-12 h-[360px] w-[360px] rounded-full border border-white/10" />
        <div className="absolute -bottom-48 -left-20 h-[500px] w-[500px] rounded-full bg-brand-500/20 blur-3xl" />
        <div className="relative flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-white/10"><ShieldCheck size={23} /></div><div><p className="text-xl font-bold tracking-tight">daylight</p><p className="text-[10px] font-semibold tracking-[.16em] text-blue-200">LEAVE MANAGEMENT</p></div></div>
        <div className="relative max-w-lg"><div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-blue-100"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Your time matters</div><h1 className="text-5xl font-semibold leading-[1.12] tracking-tight xl:text-[58px]">A little space<br />makes a big<br /><span className="text-blue-300">difference.</span></h1><p className="mt-6 max-w-md text-base leading-7 text-blue-100/75">A thoughtful, simple way to request time off, stay in the loop, and come back refreshed.</p>
          <div className="mt-10 flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[.07] p-4"><div className="flex -space-x-2">{["#f2bf9e", "#d9b6a4", "#e7c7ac"].map((color, index) => <div key={color} style={{ backgroundColor: color }} className="grid h-9 w-9 place-items-center rounded-full border-2 border-[#24395e] text-xs font-bold text-slate-700">{["J", "M", "A"][index]}</div>)}</div><div><p className="text-sm font-semibold">Better work starts with balance.</p><p className="mt-0.5 text-xs text-blue-100/70">A calmer way to handle time away.</p></div></div>
        </div>
        <p className="relative text-xs text-blue-100/50">Designed for people, built for better work.</p>
      </section>

      <section className="flex min-h-screen flex-col px-5 py-7 sm:px-10 lg:px-12 xl:px-20">
        <div className="flex items-center justify-between lg:justify-end"><Link to="/" className="flex items-center gap-2 font-bold text-ink lg:hidden"><span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white"><ShieldCheck size={18} /></span>daylight</Link><Link to={register ? "/login" : "/register"} className="text-sm font-semibold text-brand-700 hover:text-brand-800">{register ? "Sign in" : "Create account"} <ArrowUpRight size={14} className="ml-1 inline" /></Link></div>
        <div className="mx-auto flex w-full max-w-[410px] flex-1 flex-col justify-center py-12">
          <div className="mb-8"><div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">{mode === "admin" ? <ShieldCheck size={22} /> : <Check size={22} />}</div><h2 className="text-[30px] font-bold tracking-tight text-ink">{text.title}</h2><p className="mt-2 text-sm text-muted">{text.subtitle}</p></div>
          <ErrorBanner message={error} />
          <form onSubmit={submit} className="space-y-4">
            {register && <Field label="Full name" name="name" autoComplete="name" placeholder="e.g. Alex Morgan" value={values.name} onChange={update} required minLength={2} maxLength={100} />}
            <Field label="Work email" name="email" type="email" autoComplete="email" placeholder="you@company.com" value={values.email} onChange={update} required />
            <Field label="Password" name="password" type="password" autoComplete={register ? "new-password" : "current-password"} placeholder={register ? "At least 10 characters" : "Enter your password"} value={values.password} onChange={update} required minLength={register ? 10 : 1} maxLength={72} />
            {register && <div className="grid gap-4 sm:grid-cols-2"><Field label="Department" name="department" placeholder="e.g. Design" value={values.department} onChange={update} required minLength={2} maxLength={80} /><Field label="Job title" name="title" placeholder="e.g. Product designer" value={values.title} onChange={update} maxLength={80} /></div>}
            <Button type="submit" disabled={busy} className="mt-2 w-full py-3">{busy ? "Please wait..." : register ? "Create your account" : "Sign in"} {!busy && <ArrowRight size={16} />}</Button>
          </form>
          {register && <p className="mt-4 text-xs leading-5 text-muted">By creating an account, you agree to follow your organization's leave policies.</p>}
          {!register && <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5 text-xs text-muted"><span>Secure, role-based access</span>{mode === "admin" ? <div className="flex items-center gap-3"><Link to="/admin/setup" className="font-semibold text-brand-700 hover:text-brand-800">First admin setup</Link><Link to="/login" className="font-semibold text-brand-700 hover:text-brand-800">Employee sign in <ArrowRight size={12} className="ml-1 inline" /></Link></div> : <Link to="/admin/login" className="font-semibold text-brand-700 hover:text-brand-800">Administrator sign in <ArrowRight size={12} className="ml-1 inline" /></Link>}</div>}
          {register && <p className="mt-6 text-center text-sm text-muted">Already have an account? <Link to="/login" className="font-semibold text-brand-700">Sign in</Link></p>}
        </div>
        <p className="text-center text-xs text-slate-400">© {new Date().getFullYear()} Daylight. Take care of yourself.</p>
      </section>
    </div>
  );
}
