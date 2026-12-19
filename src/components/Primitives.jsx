import { LoaderCircle, Search, X } from "lucide-react";

export function Button({ children, variant = "primary", className = "", type = "button", ...props }) {
  const styles = {
    primary: "bg-brand-600 text-white shadow-sm hover:bg-brand-700 focus-visible:ring-brand-500",
    secondary: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 focus-visible:ring-slate-400",
    danger: "bg-rose-50 text-rose-700 hover:bg-rose-100 focus-visible:ring-rose-400",
    subtle: "text-slate-600 hover:bg-slate-100 focus-visible:ring-slate-300",
  };
  return <button type={type} className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`} {...props}>{children}</button>;
}

export function Field({ label, className = "", ...props }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>}
      <input className="field-control" {...props} />
    </label>
  );
}

export function SelectField({ label, children, className = "", ...props }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>}
      <select className="field-control" {...props}>{children}</select>
    </label>
  );
}

export function TextAreaField({ label, className = "", ...props }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>}
      <textarea className="field-control min-h-32 resize-y" {...props} />
    </label>
  );
}

export function SearchField({ value, onChange, placeholder = "Search...", className = "" }) {
  return (
    <div className={`relative ${className}`}>
      <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="field-control pl-10 pr-10" />
      {value && <button aria-label="Clear search" onClick={() => onChange("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"><X size={15} /></button>}
    </div>
  );
}

export function StatusBadge({ status }) {
  const variants = {
    pending: "bg-amber-50 text-amber-700 ring-amber-200",
    approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    rejected: "bg-rose-50 text-rose-700 ring-rose-200",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${variants[status] || "bg-slate-100 text-slate-600 ring-slate-200"}`}>{status}</span>;
}

export function LoadingScreen() {
  return <div className="flex min-h-screen items-center justify-center bg-canvas text-brand-600"><LoaderCircle className="animate-spin" size={28} /><span className="sr-only">Loading</span></div>;
}

export function EmptyState({ title, description, action }) {
  return <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center"><h3 className="font-semibold text-ink">{title}</h3><p className="mx-auto mt-2 max-w-sm text-sm text-muted">{description}</p>{action && <div className="mt-5">{action}</div>}</div>;
}

export function PageHeader({ eyebrow, title, description, action }) {
  return <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div>{eyebrow && <p className="mb-1 text-xs font-bold uppercase tracking-[.15em] text-brand-600">{eyebrow}</p>}<h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[30px]">{title}</h1>{description && <p className="mt-1.5 text-sm text-muted">{description}</p>}</div>{action}</div>;
}

export function ErrorBanner({ message, onDismiss }) {
  if (!message) return null;
  return <div role="alert" className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"><span>{message}</span>{onDismiss && <button onClick={onDismiss} aria-label="Dismiss error"><X size={16} /></button>}</div>;
}

export function Card({ children, className = "" }) {
  return <section className={`rounded-2xl border border-slate-100 bg-white shadow-card ${className}`}>{children}</section>;
}
